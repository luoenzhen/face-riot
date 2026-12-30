const paths={
  undo:'M8 4 3 9l5 5M4 9h10a6 6 0 0 1 0 12h-3',
  redo:'m16 4 5 5-5 5M20 9H10a6 6 0 0 0 0 12h3',
  shuffle:'M3 6h2c6 0 7 12 13 12h3m-3-3 3 3-3 3M3 18h2c2 0 3.6-1.4 5-3.6M14 9c1.4-2 2.5-3 4-3h3m-3-3 3 3-3 3',
  download:'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  expand:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5',
  drag:'M2 12h20m-3-3 3 3-3 3M5 9l-3 3 3 3M12 2v20m-3-3 3 3 3-3m-6-14 3-3 3 3',
  minus:'M5 12h14',plus:'M5 12h14M12 5v14',
  center:'M12 2v4m0 12v4M2 12h4m12 0h4M12 4a8 8 0 1 0 .01 0M12 11a1 1 0 1 0 .01 0',
  reset:'M3 4v6h6M3 10a9 9 0 1 1 1 7',
  upload:'M12 16V3m-5 5 5-5 5 5M4 15v5h16v-5',
  lock:'M6 10h12v11H6zM8 10V7a4 4 0 0 1 8 0v3',
  Identity:'M5 7V5a2 2 0 0 1 2-2h2m6 0h2a2 2 0 0 1 2 2v2m0 10v2a2 2 0 0 1-2 2h-2m-6 0H7a2 2 0 0 1-2-2v-2M9 9v1m6-1v1M9 15q3 3 6 0M12 9v4h-1',
  Hair:'M4 17Q0 6 9 4L8 2q13 1 12 13l-2 5-2-9-2-3Q11 14 5 13l2-4q-4 4-3 8zM7 15l1 5m8-5-1 5',
  Brows:'M2 12Q8 5 14 7l8 3-2 3-8-3Q8 9 2 12ZM5 16q6-5 13 .5',
  Eyes:'M1.5 12Q12-2 22.5 12 12 26 1.5 12ZM12 8a4 4 0 1 0 .01 0',
  Nose:'M11 3Q11 9 7 14t2 5l3 1 4-1q5 0 1-5M8 17l2 1m4 0 2-1',
  Mouth:'M1 12Q6 9 8 8q2-1 4 1 2-2 4-1l7 4Q12 26 1 12ZM2 12q5 1 9 0h2q4 1 9 0'
}
export const icon=name=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[name]+'"/></svg>'
