// Shadow menu check only. This does not replace the engine's reach or
// acquisition checks. Missing or stale observations cannot veto exploration.
export function keepOptional(choice,observation){
 return choice?.action?.type!=='catch'||observation?.motion!=='still';
}
