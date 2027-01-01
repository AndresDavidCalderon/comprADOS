import facebookIcon from '../../assets/brands/facebookblack.webp'
import instagramIcon from '../../assets/brands/Instagram_Glyph_Black.svg'
import youtubeIcon from '../../assets/brands/yt_icon_almostblack_digital.png'
import './Footer.css'

function Footer() {
  return (
    <footer className="site-footer">
      <p className="site-footer-copyright">
        © {new Date().getFullYear()} ADOS me gusta. Todos los derechos reservados.
      </p>
      <nav className="site-footer-socials" aria-label="Redes sociales">
        <a
          className="site-footer-social"
          href="https://www.youtube.com/channel/UCMInnZiDZMDEzw3ipTEbFRQ"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="YouTube"
        >
          <img className="site-footer-icon site-footer-icon--youtube" src={youtubeIcon} alt="" />
        </a>
        <a
          className="site-footer-social"
          href="https://www.facebook.com/ADOSmegusta"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Facebook"
        >
          <img className="site-footer-icon site-footer-icon--facebook" src={facebookIcon} alt="" />
        </a>
        <a
          className="site-footer-social"
          href="https://www.instagram.com/adosmegusta/"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Instagram"
        >
          <img className="site-footer-icon site-footer-icon--instagram" src={instagramIcon} alt="" />
        </a>
      </nav>
    </footer>
  )
}

export default Footer
