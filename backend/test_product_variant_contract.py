from types import SimpleNamespace

import pytest
from fastapi import FastAPI, HTTPException
from pydantic import ValidationError

from app.routes import productos as productos_module
from app.routes.productos import (
    Product,
    ProductInput,
    ProductKind,
    ProductVariant,
    ProductVariantInput,
    _normalized_variants,
    router,
)


def test_variant_contract_ignores_quantity_override():
    variant_data = _normalized_variants([{
        "quantity": 3,
        "quantity_override": False,
        "photos": [],
        "is_showcase": True,
    }])[0]

    variant = ProductVariant(
        quantity=variant_data["quantity"],
        photos=variant_data["photos"],
        is_showcase=variant_data["is_showcase"],
        description_override=None,
        price_override=None,
        materials_override=None,
    )
    serialized = variant.to_dict(SimpleNamespace(
        description="Descripción base",
        price=1200,
        materials=[],
    ))

    assert variant_data["quantity"] == 3
    assert "quantity_override" not in variant_data
    assert serialized["quantity"] == 3
    assert "quantity_override" not in serialized
    assert "description" not in serialized

    other_variant = ProductVariant(
        quantity=5,
        photos=[],
        is_showcase=False,
        description_override=None,
        price_override=None,
        materials_override=None,
    )
    product = Product(
        name="Producto",
        description="Descripción base",
        price=1200,
        category="collares",
        materials=[],
        is_hidden=False,
        tags=[],
        variants=[other_variant, variant],
    )
    product_data = product.to_dict()

    assert product_data["quantity"] == 8
    assert product_data["showcase_variant"] == 1
    assert all("quantity_override" not in item for item in product_data["variants"])
    assert all("description" not in item for item in product_data["variants"])


def test_color_data_is_kept_only_for_color_variants():
    color_data = ["#ff0000", "#0000ff"]
    color_variants = _normalized_variants([
        {"color_data": color_data},
        {},
    ], ProductKind.COLOR)
    named_variants = _normalized_variants([
        {"color_data": color_data},
        {},
    ], ProductKind.NAME)

    assert color_variants[0]["color_data"] == color_data
    assert color_variants[1]["color_data"] is None
    assert all(variant["color_data"] is None for variant in named_variants)

    variant = ProductVariant(
        quantity=1,
        photos=[],
        color_data=color_data,
        is_showcase=True,
    )
    serialized = variant.to_dict(SimpleNamespace(price=1200, materials=[]))
    assert serialized["color_data"] == color_data


def test_variant_name_accepts_null_empty_and_nonempty_values():
    variants = [
        ProductVariantInput.model_validate({"name": "Small"}),
        ProductVariantInput.model_validate({"name": ""}),
        ProductVariantInput.model_validate({"name": None}),
    ]

    assert [variant.name for variant in variants] == ["Small", "", None]
    normalized = _normalized_variants([
        {"name": variant.name}
        for variant in variants
    ])
    assert [variant["name"] for variant in normalized] == ["Small", "", None]
    variant = ProductVariant(
        quantity=1,
        photos=[],
        name="Small",
        is_showcase=True,
    )
    serialized = variant.to_dict(SimpleNamespace(price=1200, materials=[]))
    assert serialized["name"] == "Small"


def test_product_input_validation_requires_base_fields():
    with pytest.raises(ValidationError) as error:
        ProductInput.model_validate({"name": "Collar"})

    assert any(item["loc"] == ("description",) for item in error.value.errors())


def test_product_input_validation_rejects_invalid_nested_variant():
    with pytest.raises(ValidationError) as error:
        ProductInput.model_validate({
            "name": "Collar",
            "description": "Descripción",
            "price": 80000,
            "category": "collares",
            "variants": [{"quantity": -1}],
        })

    assert any(
        item["loc"] == ("variants", 0, "quantity")
        for item in error.value.errors()
    )


def test_product_input_accepts_editor_variant_payload():
    product = ProductInput.model_validate({
        "name": "Collar",
        "description": "Descripción",
        "price": 80000,
        "category": "collares",
        "materials": [],
        "tags": [],
        "is_hidden": False,
        "variant_kind": "color",
        "variants": [{
            "id": 12,
            "product_id": 5,
            "quantity": 2,
            "photos": ["https://example.test/photo.jpg"],
            "description_override": None,
            "price_override": None,
            "materials_override": None,
            "color_data": ["#ff0000", "#ff8080"],
            "is_showcase": True,
            "price": 80000,
            "materials": [],
        }],
    })

    assert product.variants[0].id == 12
    assert product.variants[0].product_id == 5
    assert product.variant_kind is ProductKind.COLOR
    assert not hasattr(product.variants[0], "variant_type")


def test_variant_input_rejects_removed_variant_type_field():
    with pytest.raises(ValidationError) as error:
        ProductVariantInput.model_validate({"variant_type": "Rojo"})

    assert any(item["loc"] == ("variant_type",) for item in error.value.errors())


def test_color_data_requires_hex_color_list():
    with pytest.raises(ValidationError) as error:
        ProductVariantInput.model_validate({"color_data": ["rojo"]})

    assert any(item["loc"] == ("color_data",) for item in error.value.errors())


def test_product_kind_rejects_values_outside_the_enum():
    with pytest.raises(ValidationError) as error:
        ProductInput.model_validate({
            "name": "Collar",
            "description": "Descripción",
            "price": 80000,
            "category": "collares",
            "variant_kind": "shade",
        })

    assert any(item["loc"] == ("variant_kind",) for item in error.value.errors())


def test_swagger_documents_product_kind_enum_and_variant_fields():
    app = FastAPI()
    app.include_router(router)
    schema = app.openapi()
    components = schema["components"]["schemas"]

    assert components["ProductKind"]["enum"] == ["color", "name", "none"]
    assert "variant_type" not in components["ProductVariantInput"]["properties"]
    assert "variant_type" not in components["ProductVariantOutput"]["properties"]
    assert components["ProductVariantInput"]["properties"]["name"]["anyOf"]
    assert components["ProductVariantOutput"]["properties"]["name"]["anyOf"]
    assert schema["paths"]["/productos/"]["post"]["requestBody"]
    assert schema["paths"]["/productos/{producto_id}"]["patch"]["requestBody"]


def test_delete_product_openapi_documents_token_and_validation_errors():
    app = FastAPI()
    app.include_router(router)
    operation = app.openapi()["paths"]["/productos/{producto_id}"]["delete"]
    request_body = operation["requestBody"]
    body_schema = request_body["content"]["application/json"]["schema"]

    assert request_body["required"] is True
    assert body_schema["required"] == ["token"]
    assert body_schema["properties"]["token"]["type"] == "string"
    assert body_schema["additionalProperties"] is True
    assert (
        request_body["content"]["application/json"]["examples"]["admin"]["value"]
        == {"token": "<token-obtenido-de-login>"}
    )
    assert "401" in operation["responses"]
    assert "404" in operation["responses"]
    validation_response = operation["responses"]["422"]
    assert validation_response["content"]["application/json"]["schema"] == {
        "$ref": "#/components/schemas/HTTPValidationError"
    }
    assert set(validation_response["content"]["application/json"]["examples"]) == {
        "invalid_product_id",
        "missing_body",
        "body_not_object",
    }


@pytest.mark.parametrize("body", [{}, {"token": "expired-token"}])
def test_delete_product_rejects_missing_or_invalid_security_token(monkeypatch, body):
    received_tokens = []

    def reject_token(token):
        received_tokens.append(token)
        return False

    monkeypatch.setattr(productos_module, "verifyToken", reject_token)

    with pytest.raises(HTTPException) as error:
        productos_module.delete_producto(1, body)

    assert error.value.status_code == 401
    assert received_tokens == [body.get("token")]


def test_temporary_image_upload_openapi_requires_multipart_token():
    app = FastAPI()
    app.include_router(router)
    operation = app.openapi()["paths"]["/productos/imagenes/temporales"]["post"]
    request_body = operation["requestBody"]
    schema_ref = request_body["content"]["multipart/form-data"]["schema"]["$ref"]
    schema_name = schema_ref.rsplit("/", 1)[-1]
    body_schema = app.openapi()["components"]["schemas"][schema_name]

    assert request_body["required"] is True
    assert body_schema["required"] == ["files", "token"]
    assert body_schema["properties"]["token"]["type"] == "string"
    assert "401" in operation["responses"]


def test_temporary_image_upload_rejects_invalid_token_before_upload(monkeypatch):
    received_tokens = []

    def reject_token(token):
        received_tokens.append(token)
        return False

    def unexpected_upload(*_args, **_kwargs):
        raise AssertionError("Cloudinary must not be called for an invalid token")

    monkeypatch.setattr(productos_module, "verifyToken", reject_token)
    monkeypatch.setattr(productos_module.cloudinary.uploader, "upload", unexpected_upload)

    with pytest.raises(HTTPException) as error:
        productos_module.upload_temporary_image([], "invalid-token")

    assert error.value.status_code == 401
    assert received_tokens == ["invalid-token"]
