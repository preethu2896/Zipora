import { notFound } from 'next/navigation';
import { pageMetadata } from '@/lib/seo';
import { utilityTools, utilityInfo } from '@/lib/utility-catalog';
import UtilityWorkbench from '@/components/utility-workbench';
export const dynamicParams = false;
export function generateStaticParams(){return utilityTools.map(tool=>({utility:tool.slug}));}
export async function generateMetadata({params}:{params:Promise<{utility:string}>}){const tool=utilityInfo((await params).utility);if(!tool)notFound();return pageMetadata(`/${tool.slug}/`,`${tool.name} Online Free | Zipora`,tool.description);}
export default async function Page({params}:{params:Promise<{utility:string}>}){const tool=utilityInfo((await params).utility);if(!tool)notFound();return <UtilityWorkbench config={tool}/>;}
