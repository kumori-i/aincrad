import a from 'node:assert/strict';import {prefixWindowsAny} from './prefix-general.mjs';
const f=(t,kind='still')=>({actor:'a',peer:{id:'b'},epoch:0,scene:'v',awake:true,t,peerMotor:kind==='directed'?{visibility:'pose',geometry:{body:{x:0,y:0},hands:[{x:4+t/15,y:4},{x:4+t/15,y:-4}]}}:{visibility:kind==='still'?'still':'unknown'},peerLocalContact:kind==='local'?{visibility:'radius',value:5+t/15}:{visibility:'unknown'}});
const rows=[f(0),f(15,'directed'),f(30,'directed'),f(45,'directed'),f(60,'directed'),f(75),f(90,'local'),f(105,'local'),f(120,'local'),f(135,'local'),f(150)];
const w=prefixWindowsAny(rows,'peer').windows;a.equal(w.length,2);a.equal(w[0].source,'directed');a.equal(w[1].source,'local');
const mixed=[f(0),f(15,'directed'),f(30,'directed'),f(45,'local'),f(60,'local'),f(75,'local'),f(90,'local')];a.equal(prefixWindowsAny(mixed,'peer').windows.length,0);
console.log('Directed/local scalar windows preserved, mixed representations never joined');
