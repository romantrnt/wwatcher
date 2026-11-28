export function invitationPath(input, origin) {
  if(typeof input!=='string' || input.length>2048) return null;
  const value=input.trim();
  if(!/^(https?:\/\/|\/(?:r|room)\/)/i.test(value)) return null;
  try {
    const candidate=new URL(value,origin);
    if(candidate.origin!==origin || candidate.username || candidate.password) return null;
    return /^\/(?:room|r)\/[A-Za-z0-9_-]{24}\/?$/.test(candidate.pathname) ? candidate.pathname : null;
  } catch {return null;}
}
