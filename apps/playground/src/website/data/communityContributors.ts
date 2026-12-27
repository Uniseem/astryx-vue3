/**
 * Static contributor-wall snapshot for the hash-routed docsite.
 *
 * The upstream page fetches GitHub at request time. This replication is fully
 * static, so the first twelve contributor avatars are embedded instead; there
 * is deliberately no random/Unsplash fallback. Snapshot refreshed against
 * api.github.com/repos/meta/astryx/contributors (v0.7.29 era): the live
 * upstream page fetches the same endpoint server-side, so the first twelve
 * meta/astryx contributors are embedded here.
 */
export interface CommunityContributor {
  login: string;
  avatarUrl: string;
}

export const COMMUNITY_CONTRIBUTORS: readonly CommunityContributor[] = [
  {login: 'cixzhang', avatarUrl: 'https://avatars.githubusercontent.com/u/2781099?v=4'},
  {login: 'josephfarina', avatarUrl: 'https://avatars.githubusercontent.com/u/17398284?v=4'},
  {login: 'vjeux', avatarUrl: 'https://avatars.githubusercontent.com/u/197597?v=4'},
  {login: 'rubyycheung', avatarUrl: 'https://avatars.githubusercontent.com/u/254546175?v=4'},
  {login: 'imdreamrunner', avatarUrl: 'https://avatars.githubusercontent.com/u/2252473?v=4'},
  {login: 'nynexman4464', avatarUrl: 'https://avatars.githubusercontent.com/u/1675576?v=4'},
  {login: 'ernestt', avatarUrl: 'https://avatars.githubusercontent.com/u/5867373?v=4'},
  {login: 'kentonquatman', avatarUrl: 'https://avatars.githubusercontent.com/u/847306?v=4'},
  {login: 'czarandy', avatarUrl: 'https://avatars.githubusercontent.com/u/523955?v=4'},
  {login: 'bhamodi', avatarUrl: 'https://avatars.githubusercontent.com/u/7663987?v=4'},
  {login: 'ejhammond', avatarUrl: 'https://avatars.githubusercontent.com/u/67350250?v=4'},
  {login: 'marie-lucas', avatarUrl: 'https://avatars.githubusercontent.com/u/281730156?v=4'},
];

function sizedAvatar(url: string, cssPixels: number, density: number): string {
  const parsed = new URL(url);
  parsed.searchParams.delete('s');
  parsed.searchParams.set('s', String(Math.ceil(cssPixels * density)));
  return parsed.href;
}

/** Match upstream githubAvatarImage(url, 48): 2x src plus explicit 1x/2x srcset. */
export function communityAvatarImage(url: string): {src: string; srcset: string} {
  const once = sizedAvatar(url, 48, 1);
  const twice = sizedAvatar(url, 48, 2);
  return {src: twice, srcset: `${once} 1x, ${twice} 2x`};
}
