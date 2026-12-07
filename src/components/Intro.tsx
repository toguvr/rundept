/* Abertura: tela preta só com a logo, apenas na primeira visita da sessão.
   O script roda antes da pintura e esconde a abertura nas visitas seguintes. */
export default function Intro() {
  return (
    <>
      <script
        dangerouslySetInnerHTML={{
          __html: "try{if(sessionStorage.getItem('rd-intro'))document.documentElement.classList.add('no-intro');sessionStorage.setItem('rd-intro','1')}catch(e){}",
        }}
      />
      <div className="intro" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/assets/logo/principal-creme.svg" alt="" width={312} height={277} />
      </div>
    </>
  );
}
