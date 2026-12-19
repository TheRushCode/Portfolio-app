export function publicDeepLink(raw: string): string | undefined {
  try {
    const url = new URL(raw);
    if (
      url.protocol !== 'therushcode:' ||
      url.host !== 'portfolio' ||
      url.username ||
      url.password ||
      !/^\/(?:about|services|resume|contact|privacy|(?:projects|blog)(?:\/[a-z0-9-]+)?)?$/i.test(
        url.pathname,
      )
    )
      return undefined;
    return url.pathname + url.search + url.hash;
  } catch {
    return undefined;
  }
}
