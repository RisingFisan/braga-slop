const DEFAULT_SIZE='1280x720'
const finite=v=>typeof v==='number'&&Number.isFinite(v);

function parseSize(text){
  const match=String(text).trim().toLowerCase().match(/^(\d+)x(\d+)$/);
  if(!match)throw new Error(`Size "${text}" must look like ${DEFAULT_SIZE}.`);
  const width=Number(match[1]),height=Number(match[2]);
  if(width<320||height<320||width>3840||height>3840)
    throw new Error(`Size ${text} must be between 320x320 and 3840x3840.`);
  return {width,height,text:`${width}x${height}`};
}

function normaliseHeading(deg){
  const n=Number(deg);
  if(!finite(n))throw new Error(`Heading "${deg}" must be a number of degrees.`);
  return ((n%360)+360)%360;
}

function parsePair(text){
  const match=String(text).trim().match(/^(-?\d+(?:\.\d+)?)\s*[,;]\s*(-?\d+(?:\.\d+)?)$/);
  if(!match)return null;
  return {x:Number(match[1]),z:Number(match[2])};
}

export function parseArgs(argv=[]){
  const opts={
    at:null,heading:0,pitch:0,size:DEFAULT_SIZE,
    aerial:null,hud:false,out:null,help:false
  };
  const positional=[];
  const take=(i,name)=>{
    const arg=argv[i],eq=arg.indexOf('=');
    const key=eq>-1?arg.slice(0,eq):arg,inline=eq>-1?arg.slice(eq+1):undefined;
    if(inline!==undefined){opts[name]=inline;return i}
    if(i+1>=argv.length)throw new Error(`Option ${key} needs a value. Try --help.`);
    opts[name]=argv[i+1];return i+1;
  };
  const numberOpt=(name,value)=>{
    const n=Number(value);
    if(!finite(n))throw new Error(`${name} must be a number (got "${value}").`);
    return n;
  };
  for(let i=0;i<argv.length;i++){
    const arg=argv[i];
    if(arg==='--'){positional.push(...argv.slice(i+1));break}
    if(arg==='-h'||arg==='--help'){opts.help=true;continue}
    if(!arg.startsWith('-')||/^-\d/.test(arg)){positional.push(arg);continue}
    const flag=arg.includes('=')?arg.slice(0,arg.indexOf('=')):arg;
    switch(flag){
      case '--at':case '--coords':case '--x-z':i=take(i,'at');break;
      case '--heading':i=take(i,'heading');break;
      case '--pitch':i=take(i,'pitch');break;
      case '--size':i=take(i,'size');break;
      case '--aerial':i=take(i,'aerial');break;
      case '--out':i=take(i,'out');break;
      case '--hud':opts.hud=true;break;
      default:throw new Error(`Unknown option ${flag}. Try --help.`);
    }
  }
  if(opts.help)return opts;

  if(opts.at!==null){
    if(positional.length)throw new Error('Give the position with either --at or two positional numbers, not both.');
    const pair=parsePair(opts.at);
    if(!pair)throw new Error(`Could not read --at "${opts.at}". Use x,z such as -553.1,849.1.`);
    opts.x=pair.x;opts.z=pair.z;
  }else if(positional.length===2){
    opts.x=Number(positional[0]);opts.z=Number(positional[1]);
    if(!finite(opts.x)||!finite(opts.z))throw new Error('Positional x and z must be numbers.');
  }else if(positional.length){
    throw new Error('Give the target as --at <x,z> or two positional numbers <x> <z>.');
  }else{
    throw new Error('Give a target position with --at <x,z> or <x> <z>. Try --help.');
  }
  delete opts.at;

  opts.heading=normaliseHeading(numberOpt('--heading',opts.heading));
  opts.pitch=numberOpt('--pitch',opts.pitch);
  if(opts.pitch<-80||opts.pitch>80)throw new Error('--pitch must be between -80 and 80 degrees.');
  const size=parseSize(opts.size);
  opts.size=size.text;opts.sizeWidth=size.width;opts.sizeHeight=size.height;

  if(opts.aerial!==null){
    opts.aerial=numberOpt('--aerial',opts.aerial);
    if(opts.aerial<5||opts.aerial>1200)throw new Error('--aerial span must be between 5 and 1200 metres.');
  }
  return opts;
}
