export function playerStats(level){
 return {hp:40+6*(level-1),attack:10+2*(level-1),defense:3+level-1};
}
