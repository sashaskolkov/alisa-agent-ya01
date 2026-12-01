export type Profile = "guest" | "plus" | "expired";
export type Turn = {token:string;question:string;answer:{text:string}};
export const profileOf = (s:unknown):Profile => s==="plus"||s==="expired"?s:"guest";
export type Recent={task:string;title:string};
