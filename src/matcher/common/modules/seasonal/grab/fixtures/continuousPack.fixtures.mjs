// Real torrent file lists (decoded from the .torrent info dictionaries) for AniList 102351,
// Tokyo Ghoul:re 2nd Season. Paths are relative to the torrent name; lengths are bytes.

// HorribleSubs numbered the second season 13-24 after the first season's 01-12.
export const horribleSubsReBatch = {
  infoHash: 'bb934eecaa8c4e13506d581ff390b170dcea1e01',
  name: '[HorribleSubs] Tokyo Ghoul Re (01-24) [1080p] (Unofficial batch)',
  files: [
    ['[HorribleSubs] Tokyo Ghoul re - 01 [1080p].mkv', 580480588],
    ['.pad/430516', 430516],
    ['[HorribleSubs] Tokyo Ghoul re - 02 [1080p].mkv', 579826824],
    ['.pad/1084280', 1084280],
    ['[HorribleSubs] Tokyo Ghoul re - 03 [1080p].mkv', 578843894],
    ['.pad/2067210', 2067210],
    ['[HorribleSubs] Tokyo Ghoul re - 04 [1080p].mkv', 579716173],
    ['.pad/1194931', 1194931],
    ['[HorribleSubs] Tokyo Ghoul re - 05 [1080p].mkv', 580296652],
    ['.pad/614452', 614452],
    ['[HorribleSubs] Tokyo Ghoul re - 06 [1080p].mkv', 579996279],
    ['.pad/914825', 914825],
    ['[HorribleSubs] Tokyo Ghoul re - 07 [1080p].mkv', 580512447],
    ['.pad/398657', 398657],
    ['[HorribleSubs] Tokyo Ghoul re - 08 [1080p].mkv', 579895544],
    ['.pad/1015560', 1015560],
    ['[HorribleSubs] Tokyo Ghoul re - 09 [1080p].mkv', 579692150],
    ['.pad/1218954', 1218954],
    ['[HorribleSubs] Tokyo Ghoul re - 10 [1080p].mkv', 579469393],
    ['.pad/1441711', 1441711],
    ['[HorribleSubs] Tokyo Ghoul re - 11 [1080p].mkv', 579330728],
    ['.pad/1580376', 1580376],
    ['[HorribleSubs] Tokyo Ghoul re - 12 [1080p].mkv', 777962801],
    ['.pad/80591', 80591],
    ['[HorribleSubs] Tokyo Ghoul re - 13 [1080p].mkv', 662044419],
    ['.pad/655613', 655613],
    ['[HorribleSubs] Tokyo Ghoul re - 14 [1080p].mkv', 883991141],
    ['.pad/1007003', 1007003],
    ['[HorribleSubs] Tokyo Ghoul re - 15 [1080p].mkv', 763678928],
    ['.pad/1781552', 1781552],
    ['[HorribleSubs] Tokyo Ghoul re - 16 [1080p].mkv', 683215960],
    ['.pad/455592', 455592],
    ['[HorribleSubs] Tokyo Ghoul re - 17 [1080p].mkv', 735035760],
    ['.pad/1064592', 1064592],
    ['[HorribleSubs] Tokyo Ghoul re - 18 [1080p].mkv', 683326394],
    ['.pad/345158', 345158],
    ['[HorribleSubs] Tokyo Ghoul re - 19 [1080p].mkv', 713651198],
    ['.pad/1477634', 1477634],
    ['[HorribleSubs] Tokyo Ghoul re - 20 [1080p].mkv', 732984975],
    ['.pad/1018225', 1018225],
    ['[HorribleSubs] Tokyo Ghoul re - 21 [1080p].mkv', 822728712],
    ['.pad/1452024', 1452024],
    ['[HorribleSubs] Tokyo Ghoul re - 22 [1080p].mkv', 792092692],
    ['.pad/630764', 630764],
    ['[HorribleSubs] Tokyo Ghoul re - 23 [1080p].mkv', 775622317],
    ['.pad/323923', 323923],
    ['[HorribleSubs] Tokyo Ghoul re - 24 [1080p].mkv', 833722674]
  ]
}

// A first-season-only batch numbered 01-12 (BS11 broadcast).
export const animeLandReBatch = {
  infoHash: 'cb66779d9624a2b0aae1273097978d99ec18cdd1',
  name: '[Anime Land] Tokyo Ghoul Re - EP 01~12 [BS11 720p Hi10P AAC]',
  files: [
    ['[Anime Land] Tokyo Ghoul Re - EP 07 [BS11 720p Hi10P AAC][812FF77A].mkv', 332391287],
    ['[Anime Land] Tokyo Ghoul Re - EP 08 [BS11 720p Hi10P AAC][D33B3CCF].mkv', 350631121],
    ['[Anime Land] Tokyo Ghoul Re - EP 04 [BS11 720p Hi10P AAC][9F220967].mkv', 356248070],
    ['[Anime Land] Tokyo Ghoul Re - EP 10 [BS11 720p Hi10P AAC][805D2991].mkv', 359613297],
    ['[Anime Land] Tokyo Ghoul Re - EP 02 [BS11 720p Hi10P AAC][21823CBF].mkv', 400219330],
    ['[Anime Land] Tokyo Ghoul Re - EP 05 [BS11 720p Hi10P AAC][D802F983].mkv', 410471179],
    ['[Anime Land] Tokyo Ghoul Re - EP 09 [BS11 720p Hi10P AAC][F9F417FD].mkv', 412040973],
    ['[Anime Land] Tokyo Ghoul Re - EP 06 [BS11 720p Hi10P AAC][B36402B8].mkv', 416022457],
    ['[Anime Land] Tokyo Ghoul Re - EP 12 END [BS11 720p Hi10P AAC][35D3B449].mkv', 423020530],
    ['[Anime Land] Tokyo Ghoul Re - EP 03 [BS11 720p Hi10P AAC][27A043CB].mkv', 438801648],
    ['[Anime Land] Tokyo Ghoul Re - EP 01 [BS11 720p Hi10P AAC][B28F4B1E].mkv', 462891775],
    ['[Anime Land] Tokyo Ghoul Re - EP 11 [BS11 720p Hi10P AAC][B3210977].mkv', 536434965]
  ]
}

export function manifestOf (fixture) {
  return { infoHash: fixture.infoHash, name: fixture.name,
    files: fixture.files.map(([path, length]) => ({ path: `${fixture.name}/${path}`, length })) }
}
