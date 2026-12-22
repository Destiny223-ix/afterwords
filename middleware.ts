import { NextRequest, NextResponse } from 'next/server';
import { requestClient, supabaseEnabled } from '@/lib/supabase/client';

export async function middleware(request:NextRequest){
 if(!supabaseEnabled()) return NextResponse.next();
 const scoped=requestClient(request);
 await scoped.client.auth.getUser();
 return scoped.apply(NextResponse.next({request}));
}

export const config={matcher:['/((?!api|_next/static|_next/image|favicon.ico|images|videos|fonts|icon.svg).*)']};
