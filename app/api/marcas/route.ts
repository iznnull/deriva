import {env} from 'cloudflare:workers'
import {marcas} from './tabla.js'
export function GET(request:Request){return marcas(request,env.DB)}
export function POST(request:Request){return marcas(request,env.DB)}
