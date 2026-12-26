export function priority(value:number,novelty:number,effort:number){return Math.round(((value*2+novelty+(6-effort)*2)/25)*100)}
export function verdict(value:number,novelty:number,effort:number){const n=priority(value,novelty,effort);return n>=76?"Build a small test":n>=56?"Validate first":"Park for now"}
