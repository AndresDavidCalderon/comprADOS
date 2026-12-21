from fastapi import APIRouter, Body, Form, UploadFile, HTTPException
from rapidfuzz import process, fuzz,utils
import cloudinary
import cloudinary.uploader
from cloudinary.utils import cloudinary_url
from dotenv import load_dotenv
import os
import re
from decimal import Decimal
from enum import Enum
from pydantic import BaseModel, ConfigDict, Field, field_validator
from sqlalchemy.orm import Session, relationship, selectinload
from sqlalchemy import Column, BigInteger, Integer, String, Boolean, ARRAY, ForeignKey, Numeric, Enum as SQLAlchemyEnum
from sqlalchemy.dialects.postgresql import JSONB
from app.database.db import read_db, save_to_db,Base, engine
from .auth import verifyToken
load_dotenv()  # Load environment variables from .env file



# Configuration       
cloudinary.config( 
    cloud_name = "oltirrkj", 
    api_key = "168195489512692", 
    api_secret = os.getenv("CLOUDINARY_API_SECRET"), # Se que la seguridad no es la prioridad, pero para conseguir esta clave,
    # escribanme a whatsapp para que la puedan poner en el .env. es mamón pero el repo es público creo.
    secure=True
)

router = APIRouter(
    prefix="/productos",
    tags=["productos"]
)


class ProductKind(str, Enum):
    COLOR = "color"
    NAME = "name"
    NONE = "none"


class ProductVariantInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    id: int | None = None
    product_id: int | None = None
    quantity: int = Field(default=0, ge=0)
    photos: list[str] | None = None
    name: str | None = None
    description_override: str | None = None
    price_override: Decimal | None = Field(default=None, ge=0, max_digits=12, decimal_places=2)
    materials_override: list[str] | None = None
    color_data: list[str] | None = Field(
        default=None,
        description="Lista de códigos hexadecimales cuando variant_kind es 'color'.",
    )
    is_showcase: bool = False
    price: Decimal | None = None
    materials: list[str] | None = None

    @field_validator("color_data")
    @classmethod
    def validate_color_data(cls, value: list[str] | None) -> list[str] | None:
        if value is not None and any(not re.fullmatch(r"#[0-9a-fA-F]{6}", color) for color in value):
            raise ValueError("color_data must contain hexadecimal color codes.")
        return value


class ProductInput(BaseModel):
    name: str = Field(min_length=1)
    description: str = Field(min_length=1)
    price: Decimal = Field(gt=0, max_digits=12, decimal_places=2)
    category: str = Field(min_length=1)
    variant_kind: ProductKind = Field(
        default=ProductKind.NONE,
        description="Indica si el producto tiene variantes de color, nombre o ninguna.",
    )
    materials: list[str] | None = Field(default_factory=list)
    is_hidden: bool = False
    tags: list[str] = Field(default_factory=list)
    variants: list[ProductVariantInput] | None = None
    quantity: int = Field(default=0, ge=0)
    photos: list[str] | None = None


class ProductUpdateInput(BaseModel):
    name: str | None = Field(default=None, min_length=1)
    description: str | None = Field(default=None, min_length=1)
    price: Decimal | None = Field(default=None, gt=0, max_digits=12, decimal_places=2)
    category: str | None = Field(default=None, min_length=1)
    variant_kind: ProductKind = Field(
        default=ProductKind.NONE,
        description="Indica si el producto tiene variantes de color, nombre o ninguna.",
    )
    materials: list[str] | None = None
    is_hidden: bool | None = None
    tags: list[str] | None = None
    variants: list[ProductVariantInput] | None = None
    quantity: int | None = Field(default=None, ge=0)
    photos: list[str] | None = None


class CreateProductRequest(BaseModel):
    token: str
    producto: ProductInput


class UpdateProductRequest(BaseModel):
    token: str
    producto: ProductUpdateInput


class ProductVariantOutput(BaseModel):
    id: int
    product_id: int
    quantity: int
    photos: list[str]
    name: str | None
    description_override: str | None
    price_override: float | None
    materials_override: list[str] | None
    color_data: list[str] | None
    is_showcase: bool
    price: float
    materials: list[str]


class ProductOutput(BaseModel):
    id: int
    name: str
    description: str
    price: float
    category: str
    variant_kind: ProductKind | None
    materials: list[str]
    is_hidden: bool
    quantity: int
    photos: list[str]
    tags: list[str]
    variants: list[ProductVariantOutput]
    showcase_variant: int | None


class Product(Base):
    __tablename__ = "products"
    id = Column(BigInteger, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False)
    description = Column(String, nullable=False)
    price = Column(Numeric(12, 2), nullable=False)
    category = Column(String, nullable=False)
    variant_kind = Column(
        SQLAlchemyEnum(
            ProductKind,
            name="product_variant_kind",
            values_callable=lambda enum: [value.value for value in enum],
        ),
        nullable=True,
        default=ProductKind.NONE,
    )
    materials = Column(ARRAY(String), nullable=True)
    is_hidden = Column(Boolean, nullable=False, default=False)
    tags = Column(ARRAY(String), nullable=True)
    variants = relationship(
        "ProductVariant",
        back_populates="product",
        cascade="all, delete-orphan",
        order_by="ProductVariant.id",
    )

    def to_dict(self):
        variants = [variant.to_dict(self) for variant in self.variants]
        showcase_variant_index = next(
            (index for index, variant in enumerate(variants) if variant["is_showcase"]),
            None,
        )
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "price": float(self.price),
            "category": self.category,
            "variant_kind": self.variant_kind.value if self.variant_kind else None,
            "materials": self.materials or [],
            "is_hidden": self.is_hidden,
            "quantity": sum(variant["quantity"] for variant in variants),
            "photos": variants[showcase_variant_index]["photos"] if showcase_variant_index is not None else [],
            "tags": self.tags or [],
            "variants": variants,
            "showcase_variant": showcase_variant_index,
        }

class Tag(Base):
    __tablename__ = "tags"
    id = Column(BigInteger, primary_key=True, autoincrement=True)
    name = Column(String, nullable=False, unique=True)

class ProductVariant(Base):
    __tablename__ = "product_variants"

    id = Column(BigInteger, primary_key=True, autoincrement=True)
    product_id = Column(BigInteger, ForeignKey("products.id", ondelete="CASCADE"), nullable=False)
    quantity = Column(Integer, nullable=False, default=0)
    photos = Column(ARRAY(String), nullable=False, default=list)
    name = Column(String, nullable=True)
    description_override = Column(String, nullable=True)
    price_override = Column(Numeric(12, 2), nullable=True)
    materials_override = Column(ARRAY(String), nullable=True)
    color_data = Column(JSONB, nullable=True)
    is_showcase = Column(Boolean, nullable=False, default=False)
    product = relationship("Product", back_populates="variants")

    def to_dict(self, product=None):
        product = product or self.product
        return {
            "id": self.id,
            "product_id": self.product_id,
            "quantity": self.quantity,
            "photos": self.photos or [],
            "name": self.name,
            "description_override": self.description_override,
            "price_override": float(self.price_override) if self.price_override is not None else None,
            "materials_override": self.materials_override,
            "color_data": self.color_data,
            "price": float(self.price_override if self.price_override is not None else product.price),
            "materials": self.materials_override if self.materials_override is not None else (product.materials or []),
            "is_showcase": self.is_showcase,
        }


def _normalized_variants(variants, variant_kind=ProductKind.NONE):
    if not isinstance(variants, list) or not variants:
        raise HTTPException(status_code=400, detail="El producto debe tener al menos una variante.")
    if sum(bool(variant.get("is_showcase")) for variant in variants) > 1:
        raise HTTPException(status_code=400, detail="Solo puede haber una variante de escaparate.")

    normalized = []
    has_showcase = any(bool(variant.get("is_showcase")) for variant in variants)
    for index, variant in enumerate(variants):
        quantity = int(variant.get("quantity", 0))
        if quantity < 0:
            raise HTTPException(status_code=400, detail="La cantidad de una variante no puede ser negativa.")
        normalized.append({
            "id": variant.get("id"),
            "quantity": quantity,
            "photos": variant.get("photos") or [],
            "name": variant.get("name"),
            "description_override": variant.get("description_override"),
            "price_override": variant.get("price_override"),
            "materials_override": variant.get("materials_override"),
            "color_data": variant.get("color_data"),
            "is_showcase": bool(variant.get("is_showcase")) or (not has_showcase and index == 0),
        })
    if variant_kind != ProductKind.COLOR:
        for variant in normalized:
            variant["color_data"] = None
    return normalized


def _new_variant(data):
    return ProductVariant(
        quantity=data["quantity"],
        photos=data["photos"],
        name=data.get("name"),
        description_override=data.get("description_override"),
        price_override=data.get("price_override"),
        materials_override=data.get("materials_override"),
        color_data=data.get("color_data"),
        is_showcase=data["is_showcase"],
    )

def insert_tags(tag_list):
    with Session(engine) as session:
        for tag_name in tag_list:
            existing_tag = session.query(Tag).filter(Tag.name == tag_name).first()
            if not existing_tag:
                new_tag = Tag(name=tag_name)
                session.add(new_tag)
        session.commit()

#----- Endpoints -----#

@router.get(
    "/",
    response_model=list[ProductOutput],
    summary="Listar productos",
    description="Devuelve los productos; variant_kind usa color, name o none.",
)
def get_productos():
    with Session(engine) as session:
        productos = session.query(Product).options(selectinload(Product.variants)).all()
        return [producto.to_dict() for producto in productos]

# Las imagenes son primero subidas "temporalmente", huerfanas, y luego se asocian a un producto cuando este es creado.
@router.post(
    "/imagenes/temporales",
    summary="Subir imágenes temporales",
    description="Requiere un token de administrador válido como campo del formulario multipart.",
    responses={
        401: {"description": "El token falta, es inválido o ya no es válido."},
    },
)
def upload_temporary_image(files: list[UploadFile], token: str = Form(...)):
    """Endpoint para subir una imagen temporal a Cloudinary"""
    if not verifyToken(token):
        raise HTTPException(status_code=401, detail="Token inválido o expirado.")

    urls = []
    for file in files:
        result = cloudinary.uploader.upload(file.file, folder="productos/temporal")
        urls.append(result["secure_url"])
    return {"urls": urls}

@router.post(
    "/",
    response_model=ProductOutput,
    summary="Crear producto",
    description="Crea un producto. variant_kind acepta color, name o none; color_data es una lista de hexadecimales para variantes de color.",
)
def create_producto(body: CreateProductRequest):
    if not verifyToken(body.token):
        raise HTTPException(status_code=401, detail="Token inválido o expirado.")
    product_data = body.producto
    if product_data.variants is None:
        variant_data = [{
            "quantity": product_data.quantity,
            "photos": product_data.photos or [],
            "is_showcase": True,
        }]
    else:
        variant_data = [
            variant.model_dump(exclude_unset=True)
            for variant in product_data.variants
        ]
    variant_data = _normalized_variants(variant_data, product_data.variant_kind)

    with Session(engine) as session:
        nuevo_producto = Product(
            name=product_data.name,
            description=product_data.description,
            price=product_data.price,
            category=product_data.category,
            variant_kind=product_data.variant_kind,
            materials=product_data.materials,
            is_hidden=product_data.is_hidden,
            tags=product_data.tags,
        )
        insert_tags(nuevo_producto.tags)
        nuevo_producto.variants = [_new_variant(variant) for variant in variant_data]
        session.add(nuevo_producto)
        session.commit()
        session.refresh(nuevo_producto)
        return nuevo_producto.to_dict()

@router.patch(
    "/{producto_id}",
    response_model=ProductOutput,
    summary="Actualizar producto",
    description="Actualiza datos de un producto. variant_kind acepta color, name o none; color_data es una lista de hexadecimales para variantes de color.",
)
def update_producto(producto_id: int, body: UpdateProductRequest):
    if not verifyToken(body.token):
        raise HTTPException(status_code=401, detail="Token inválido o expirado.")
    with Session(engine) as session:
        producto = session.query(Product).options(selectinload(Product.variants)).filter(Product.id == producto_id).first()
        if not producto:
            raise HTTPException(status_code=404, detail="Producto no encontrado.")

        product_data = body.producto
        product_fields = product_data.model_dump(exclude_unset=True)
        for key in ("name", "description", "price", "category", "materials", "is_hidden", "tags"):
            if key in product_fields:
                setattr(producto, key, product_fields[key])

        if "variants" in product_fields:
            variant_kind = (
                product_data.variant_kind
                if "variant_kind" in product_data.model_fields_set
                else producto.variant_kind or ProductKind.NONE
            )
            variant_data = _normalized_variants(
                [
                    variant.model_dump(exclude_unset=True)
                    for variant in product_data.variants
                ] if product_data.variants is not None else None,
                variant_kind,
            )
            if "variant_kind" in product_data.model_fields_set:
                producto.variant_kind = product_data.variant_kind
            existing_variants = {variant.id: variant for variant in producto.variants}
            for variant in producto.variants:
                variant.is_showcase = False
            session.flush()

            retained_ids = set()
            for data in variant_data:
                variant_id = data.get("id")
                variant = existing_variants.get(int(variant_id)) if variant_id is not None else None
                if variant is None:
                    variant = _new_variant(data)
                    variant.product = producto
                    session.add(variant)
                else:
                    retained_ids.add(variant.id)
                    variant.quantity = data["quantity"]
                    variant.photos = data["photos"]
                    variant.name = data.get("name")
                    variant.description_override = data.get("description_override")
                    variant.price_override = data.get("price_override")
                    variant.materials_override = data.get("materials_override")
                    variant.color_data = data.get("color_data")
                variant.is_showcase = data["is_showcase"]

            for variant_id, variant in existing_variants.items():
                if variant_id not in retained_ids:
                    session.delete(variant)
        elif "variant_kind" in product_data.model_fields_set:
            producto.variant_kind = product_data.variant_kind
        elif "quantity" in product_fields or "photos" in product_fields:
            showcase = next((variant for variant in producto.variants if variant.is_showcase), None)
            if showcase:
                if product_fields.get("quantity") is not None:
                    showcase.quantity = product_fields["quantity"]
                if "photos" in product_fields:
                    showcase.photos = product_fields["photos"] or []
        insert_tags(producto.tags)
        session.commit()
        session.refresh(producto)
        session.expire(producto, ["variants"])
        return producto.to_dict()

@router.delete(
    "/{producto_id}",
    summary="Eliminar producto",
    description=(
        "Elimina el producto indicado. El cuerpo JSON debe incluir `token`, "
        "un token válido obtenido mediante `POST /auth/login`. El token se envía "
        "en el cuerpo, no en un encabezado Authorization. Un token ausente o "
        "inválido produce 401."
    ),
    responses={
        200: {
            "description": "Producto eliminado exitosamente.",
            "content": {
                "application/json": {
                    "schema": {
                        "type": "object",
                        "properties": {"message": {"type": "string"}},
                        "required": ["message"],
                    },
                    "example": {"message": "Producto eliminado exitosamente"},
                }
            },
        },
        401: {
            "description": "El cuerpo no contiene un token válido.",
            "content": {
                "application/json": {
                    "example": {"detail": "Token inválido o expirado."}
                }
            },
        },
        404: {
            "description": "No existe un producto con ese ID.",
            "content": {
                "application/json": {
                    "example": {"detail": "Producto no encontrado."}
                }
            },
        },
        422: {
            "description": (
                "El ID debe ser un entero y el cuerpo debe ser un objeto JSON. "
                "Cada elemento de `detail` indica la ubicación (`loc`), el "
                "mensaje (`msg`) y el tipo de error (`type`)."
            ),
            "content": {
                "application/json": {
                    "schema": {"$ref": "#/components/schemas/HTTPValidationError"},
                    "examples": {
                        "invalid_product_id": {
                            "summary": "El ID de la ruta no es un entero",
                            "value": {
                                "detail": [
                                    {
                                        "type": "int_parsing",
                                        "loc": ["path", "producto_id"],
                                        "msg": "Input should be a valid integer",
                                        "input": "abc",
                                    }
                                ]
                            },
                        },
                        "missing_body": {
                            "summary": "Falta el cuerpo JSON",
                            "value": {
                                "detail": [
                                    {
                                        "type": "missing",
                                        "loc": ["body"],
                                        "msg": "Field required",
                                    }
                                ]
                            },
                        },
                        "body_not_object": {
                            "summary": "El cuerpo JSON no es un objeto",
                            "value": {
                                "detail": [
                                    {
                                        "type": "dict_type",
                                        "loc": ["body"],
                                        "msg": "Input should be a valid dictionary",
                                        "input": [],
                                    }
                                ]
                            },
                        },
                    },
                }
            },
        },
    },
)
def delete_producto(
    producto_id: int,
    body: dict = Body(
        ...,
        description="Objeto JSON con el token de seguridad requerido.",
        openapi_examples={
            "admin": {
                "summary": "Token de administrador",
                "value": {"token": "<token-obtenido-de-login>"},
            }
        },
        json_schema_extra={
            "properties": {
                "token": {
                    "type": "string",
                    "description": "Token válido devuelto por POST /auth/login.",
                }
            },
            "required": ["token"],
            "additionalProperties": True,
        },
    ),
):
    """Elimina un producto usando un token de seguridad enviado en el cuerpo."""
    if not verifyToken(body.get("token")):
        raise HTTPException(status_code=401, detail="Token inválido o expirado.")
    with Session(engine) as session:
        producto = session.query(Product).filter(Product.id == producto_id).first()
        if not producto:
            raise HTTPException(status_code=404, detail="Producto no encontrado.")
        session.delete(producto)
        session.commit()
    return {"message": "Producto eliminado exitosamente"}

@router.get("/etiquetas")
def get_etiquetas():
    """Endpoint para obtener todas las etiquetas existentes"""
    with Session(engine) as session:
        etiquetas = session.query(Tag).all()
        return [etiqueta.name for etiqueta in etiquetas]

@router.get("/listaProductos")
def get_producto(ids: list[int]):
    """Endpoint para obtener un producto por su ID"""
    productos = read_db()["productos"]
    resultados=[]
    for id in ids:
        for producto in productos:
            if producto["id"] == id:
                resultados.append(producto)
    return resultados

@router.get("/categorias/{categoria}", response_model=list[ProductOutput])
def get_productos_por_categoria(categoria: str):
    """Endpoint para obtener productos por categoría"""
    productos = get_productos()
    resultados = [producto for producto in productos if producto.get("category","") == categoria]
    return resultados

@router.get("/search", response_model=list[ProductOutput])
def search_productos(query: str):
    with Session(engine) as session:
        productos = session.query(Product).options(selectinload(Product.variants)).all()
        buscables = [f"{producto.name} {producto.description} {producto.category} {' '.join(producto.tags or [])} {i}" for i, producto in enumerate(productos)]
        rank = process.extract(query, buscables, limit=15, scorer=fuzz.WRatio, processor=utils.default_process)
        rank.sort(key=lambda x: x[1], reverse=True)
        def isAcceptableByToken(result):
            return fuzz.partial_ratio(query, result[0]) > 50
        rank = list(filter(isAcceptableByToken, rank))
        return [productos[int(x[2])].to_dict() for x in rank]