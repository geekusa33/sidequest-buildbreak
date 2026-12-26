import {httpRouter} from "convex/server";
import {httpAction} from "./_generated/server";
import {html} from "./hostedBundle";
const http=httpRouter();
http.route({path:"/",method:"GET",handler:httpAction(async()=>new Response(html,{
 headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","Referrer-Policy":"no-referrer","X-Content-Type-Options":"nosniff",
 "Content-Security-Policy":"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src https://*.convex.cloud wss://*.convex.cloud; img-src data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'"},
}))});
export default http;
