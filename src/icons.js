const icons={
  hammer:'<path d="m3 19 10-10 3 3L6 22zM6 5l4-4 13 13-4 4zM8 7l4-4m5 13 4-4"/>',
  leaf:'<path d="M6 19C3 12 7 5 21 3c-3 4 1 17-13 16M3 22 17 8m-7 7 1-5m1 3 4-1"/>',
  shield:'<path d="M12 2c3 3 6 3 9 3-1 11-3 14-9 17C6 19 4 16 3 5c3 0 6 0 9-3ZM12 6v12M8 9l4 2 4-2"/>',
  axe:'<path d="m4 21 14-17m-6 1 7 6m-5-7C9 3 9 2 7 2 4 5 3 7 3 11c3-2 5-3 8-3m8 2 3 6c-2 3-6 5-9 5 2-4 3-6 3-8m-9 6-2-2"/>',
  sound:'<path d="M4 9h4l5-5v16l-5-5H4zm13-1a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute:'<path d="M3 9h4l5-5v16l-5-5H3zm13 0 6 6m0-6-6 6"/>',
  full:'<path d="M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5"/>',
  help:'<path d="M2 5q6-2 10 1 4-3 10-1v15q-6-2-10 1-4-3-10-1ZM12 6v15M5 9h4m-4 4h4m6-4h4m-4 4h4"/>',
  flag:'<path d="M5 22V3m0 1c6-5 8 4 16 0l-3 5 3 5c-8 4-10-5-16 0"/>',
  cart:'<path d="m1 6 3 1 2 9h14l2-8H5m1 0c1-7 6-5 8 0 1-6 5-6 6 0M8 11h10"/><circle cx="8" cy="19" r="2"/><circle cx="18" cy="19" r="2"/>',
  coin:'<ellipse cx="12" cy="12" rx="9" ry="9"/><path d="m12 6 4 6-4 6-4-6z"/>',
  bag:'<path d="M8 3h8l-2 5 4 4c4 6 1 9-6 9s-10-3-6-9l4-4zM7 8h10"/>',
  cross:'<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>',
  sword:'<path d="M7 14 17 4l4-1-1 4L10 17m-6-5 8 8m-5-4-4 5"/>',
  bow:'<path d="M3 4c10-1 18 6 17 17L3 4zm1 16L20 4m-5 0h5v5M3 17v4h4"/>',
  close:'<path d="m5 5 14 14M19 5 5 19"/>',
  next:'<path d="M3 12h18m-7-7 7 7-7 7"/>'
}
export const icon=(id,size=22)=>'<svg width="'+size+'" height="'+size+'" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+icons[id]+'</svg>'
export const seal=(id)=>'<span class="seal"><i></i><b>'+icon(id,28)+'</b><i></i></span>'

