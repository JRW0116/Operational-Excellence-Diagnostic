import { getUser } from '@netlify/identity';
export default async (request, context) => {
 const path = new URL(request.url).pathname;
 if (path === '/' || path === '/index.html' || path.startsWith('/.netlify/') || /^\/assets\/(?:index|shared)-[^/]+\.(?:js|css)$/.test(path)) return context.next();
 const user = await getUser();
 if (!user) return new Response('Sign in to access the diagnostic.', {status:401,headers:{'Cache-Control':'no-store','Content-Type':'text/plain; charset=utf-8'}});
 return context.next();
};
export const config = { path: '/*', onError: 'fail' };
