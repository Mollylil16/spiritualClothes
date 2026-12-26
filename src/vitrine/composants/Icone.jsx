const T = {
  sac: 'M6 8h12l1 12H5L6 8Zm3 0V6.5a3 3 0 0 1 6 0V8', menu: 'M4 8h16M4 16h16', fermer: 'm6 6 12 12M18 6 6 18', plus: 'M12 5v14M5 12h14', moins: 'M5 12h14', fleche: 'M5 12h14m-6-6 6 6-6 6', retour: 'M19 12H5m6-6-6 6 6 6',
  recherche: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14Zm5-2 4 4', tourner: 'M4 12c0-2.2 3.6-4 8-4s8 1.8 8 4-3.6 4-8 4m0 0 2.5-2.5M12 16l2.5 2.5', ok: 'm5 12.5 4.5 4.5L19 7.5', corbeille: 'M5 7h14M10 7V5h4v2m-7 0 1 12h8l1-12', crayon: 'M5 19l1-4L16 5l3 3L9 18l-4 1Z',
  apercu: 'M4 19V9m5 10V5m5 14v-7m5 7V8', commandes: 'M6 4h12v16l-3-2-3 2-3-2-3 2V4Zm3 5h6m-6 4h6', livraisons: 'M3 7h11v9H3V7Zm11 3h4l3 3v3h-7m-7 3a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm10 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z', clients: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm-7 8c.6-3.6 3.3-5.500 7-5.500s6.400 1.900 7 5.500',
  articles: 'm8 4-5 3 2 4 2-1v10h10V10l2 1 2-4-5-3c-1.500 3-6.500 3-8 0Z', promotions: 'M4 12V4h8l8 8-8 8-8-8Zm4.500-3.500h.01', annonces: 'M4 10v4h3l8 4V6l-8 4H4Zm14-1.500a5 5 0 0 1 0 7', reglages: 'M4 7h9m4 0h3M4 17h3m4 0h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Zm-6 10a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5Z', sortir: 'M10 5H5v14h5m4-10 3 3-3 3m3-3H9', telecharger: 'M12 4v11m-4-4 4 4 4-4M5 20h14', imprimer: 'M7 9V4h10v5M7 17H4V9h16v8h-3m-10-3h10v6H7v-6Z',
};
export default function Icone({ nom, taille = 22 }) {
  return <svg width={taille} height={taille} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={T[nom]} /></svg>;
}
