// All four reference portraits have the same 512 × 494 canvas and an intact silhouette.
export const GUARDIAN_PORTRAITS = {
  bridge: {
    art: 'assets/expedition/guardian-portraits-v1/bridge.webp',
    inkWidth: 393, seed: 8,
    eyes: [[261,82,9,5], [278,82,10,5]],
    // Ribbon and sleeve on the outstretched arm. The braid and star staff stay still.
    cloth: [[292,408,470,155,375,4], [301,423,470,363,488,3]]
  },
  whale: {
    art: 'assets/expedition/guardian-portraits-v1/whale.webp',
    inkWidth: 477, seed: 5,
    eyes: [[271,50,9,5], [288,55,8,6]],
    cloth: [[363,453,510,141,342,4], [23,85,172,307,474,-3]]
  },
  watch: {
    art: 'assets/expedition/guardian-portraits-v1/watch.webp',
    inkWidth: 441, seed: 6,
    eyes: [[256,47,10,6], [275,51,9,6]],
    // The braid and loose cloth move independently of the shield and mace.
    cloth: [[82,126,177,82,238,-3], [195,225,256,303,461,2]]
  },
  deep: {
    art: 'assets/expedition/guardian-portraits-v1/deep.webp',
    inkWidth: 457, seed: 9,
    eyes: [[258,65,9,5], [275,71,8,4]],
    cloth: [[335,434,505,168,358,4], [17,91,172,318,480,-3]]
  }
};
