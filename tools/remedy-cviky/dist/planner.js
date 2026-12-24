/* Browser and Node share the same deterministic preview rules. */
(function (root) {
  function normalize(value) {
    return value.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }
  function youtube(value) {
    try {
      const url = new URL(value.trim());
      if (url.protocol !== 'https:' || url.username || url.password || url.port) return null;
      const host = url.hostname.replace(/^(www|m)\./, '');
      const [route, clip] = url.pathname.slice(1).split('/');
      let id;
      if (host === 'youtu.be') id = route;
      if (host === 'youtube.com') {
        if (route === 'watch') id = url.searchParams.get('v');
        if (['shorts', 'embed'].includes(route)) id = clip;
      }
      if (!id || !/^[a-zA-Z0-9_-]{11}$/.test(id)) return null;
      const time = url.searchParams.get('t') || url.searchParams.get('start') || '0';
      const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(time);
      if (!match) return null;
      const seconds = Number(match[1] || 0)*3600 + Number(match[2] || 0)*60 + Number(match[3] || 0);
      if (!Number.isSafeInteger(seconds) || seconds > 604800) return null;
      return 'https://www.youtube.com/watch?v=' + id + (seconds ? '&t=' + seconds + 's' : '');
    } catch { return null; }
  }
  function suggest(input, library) {
    const parts = normalize(input).split(/[,;]+/).map(x => x.trim());
    const area = parts.shift().replace(/^(bolest(i)? |bolava |bolave )(v )?/, '');
    const key = /^(bedra|bedrech|beder|zad|zada|krize)$/.test(area) ? 'bedra' :
      /^(koleno|kolena|koleni)$/.test(area) ? 'koleno' : area;
    if (!key || parts.some(p => !['vleze','jen vleze','na vsech ctyrech','ve stoje','bez pomucek'].includes(p))) return [];
    return library.filter(ex => ex.approved && normalize(ex.area) === key &&
      parts.every(p => p === 'bez pomucek' ? ex.unassisted === true :
        normalize(ex.position) === p.replace(/^jen /, '')))
      .map(ex => ({id:ex.id, dose:ex.dose}));
  }
  function reorder(list, from, to) {
    if (![from,to].every(i => Number.isInteger(i) && i >= 0 && i < list.length)) return list;
    const result = list.slice();
    result.splice(to, 0, ...result.splice(from, 1));
    return result;
  }
  const api = {normalize, youtube, suggest, reorder};
  if (typeof module !== 'undefined') module.exports = api;
  else root.RemedyPlanner = api;
})(globalThis);
