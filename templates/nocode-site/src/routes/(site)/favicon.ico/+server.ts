import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

/** Crawlers and old browsers ask for /favicon.ico whatever the page links; send them to the site's icon. */
export const GET: RequestHandler = () => redirect(301, '/favicon.svg');
