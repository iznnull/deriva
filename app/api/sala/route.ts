import {env} from 'cloudflare:workers'
import {handle} from './rooms.js'
export function POST(request:Request){return handle(request,env.DB)}
