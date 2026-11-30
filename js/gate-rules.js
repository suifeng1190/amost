export const validPasscode=value=>String(value).trim()==='tmy真帅';
export const aligned=(position,target)=>Number.isFinite(position)&&Number.isFinite(target)&&position>=0&&position<=100&&target>=48&&target<=88&&Math.abs(position-target)<3;
export const validSession=(entered,now=Date.now())=>Number.isFinite(entered)&&entered>0&&entered<=now&&now-entered<=12*60*60*1000;
