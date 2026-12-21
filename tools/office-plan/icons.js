const paths={
  pen:'M3 21l1-5L17 3q1-1 2 0l2 2q1 1 0 2L8 20Zm12-16 4 4M4 16l4 4',
  box:'M3 7V3h4m4 0h2m4 0h4v4m0 4v2m0 4v4h-4m-4 0h-2m-4 0H3v-4m0-4v-2M8 8h8v8H8z',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  select:'M5 3l15 10-7 1-4 7Z',
  pan:'M8 11V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v7a7 7 0 0 1-7 7c-4 0-5-2-7-5l-3-5q0-3 3-1l2 2Z',
  room:'M4 20V4h16v16h-5m-4 0H4M4 11h7V4',
  wall:'M3 5h18v14H3zM3 12h18M9 5v7m6 0v7',
  window:'M3 4h18v16H3zM12 4v16M3 9h18',
  door:'M3 21V3a18 18 0 0 1 18 18H3Zm0 0 12-12',
  desk:'M3 20V9h18v11M3 13h18m-6 0v4h6M8 6h8',
  furniture:'M5 12V8q0-3 3-3h8q3 0 3 3v4M5 18v2m14-2v2M2 14q0-4 4-2v2h12v-2q4-2 4 2v4H2Z',
  stairs:'M2 20h5v-5h5v-5h5V5h5M2 12l8-8M4 4h6v6',
  note:'M4 3h16v12l-6 6H4zM14 21v-6h6M8 8h8m-8 4h4',
  undo:'M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2',
  redo:'M15 5l6 6-6 6m6-6H10a6 6 0 0 0-6 6v2',
  open:'M3 18V5h7l3 3h7v4M3 19l3-7h16l-3 7Z',
  save:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  layers:'M2 7l10-5 10 5-10 5Zm0 5 10 5 10-5M2 17l10 5 10-5',
  plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  eye:'M2 12Q12-3 22 12 12 27 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  grid:'M8 3v18m8-18v18M3 8h18M3 16h18',
  fit:'M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5',
  copy:'M9 9h12v12H9zM5 15H3V3h12v2',
  rotate:'M20 11a8 8 0 1 0-2 7m2-13v6h-6',
  delete:'M4 6h16M9 6V3h6v3m3 0-1 15H7L6 6m4 4v7m4-7v7',
  check:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8 12l3 3 5-6'
};
export function icon(name){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('aria-hidden','true');
  const path=document.createElementNS(svg.namespaceURI,'path');
  path.setAttribute('d',paths[name]);
  svg.append(path);
  return svg;
}
