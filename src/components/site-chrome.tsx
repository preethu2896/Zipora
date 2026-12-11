'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu,X,ArrowRight } from 'lucide-react';
import { companyPaths, siteTools } from '@/lib/tool-summaries';
import { useToolSearch } from './tool-search';
import { HomeHeader } from './home-header';

function useCompanyPath() {
 const path = usePathname().replace(/\/+$/, '') + '/';
 if (companyPaths.includes(path)) return path;
 if (path.startsWith('/blog/')) return '/blog/';
 if (path.startsWith('/compare/')) return '/compare/';
}

function useToolPath() {
 const slug = usePathname().replace(/^\/+|\/+$/g, '');
 const canonical = slug === 'image-resizer' ? 'resize-image' : slug === 'pdf-compressor' ? 'compress-pdf' : slug;
 return siteTools.some(tool => tool.slug === canonical) ? canonical : undefined;
}
export function Brand(){return <span className="brand"><img className="brand-logo" src="/logo-small.webp" width={48} height={44} alt="" aria-hidden="true"/><img className="brand-wordmark" src="/wordmark-small.webp" width={112} height={38} alt="Zipora"/></span>;}
function scrollBrandToTop(){if(window.location.pathname==='/')window.scrollTo({top:0,left:0,behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
export function SiteHeader({active}:{active?:string}){
 const [open,setOpen]=useState(false);const {setQuery}=useToolSearch();
 const toolPath = useToolPath();
 const companyPath = useCompanyPath();
 if (toolPath) return <HomeHeader key={toolPath} toolPath={toolPath}/>;
 if (companyPath) return <HomeHeader key={companyPath} companyPath={companyPath}/>;
 return <header className="site-header"><div className="header-inner"><Link prefetch={false} href="/#top" className="brand-link" aria-label="Zipora home" onClick={()=>{setQuery('');setOpen(false);scrollBrandToTop();}}><Brand/></Link><button className="menu-toggle" aria-label={open?'Close navigation':'Open navigation'} aria-expanded={open} aria-controls="main-navigation" onClick={()=>setOpen(!open)}>{open?<X/>:<Menu/>}</button><nav id="main-navigation" className={open?'is-open':''} aria-label="Main navigation"><Link prefetch={false} href="/#tools" onClick={()=>{setOpen(false);setQuery('');}}>All Tools</Link><Link prefetch={false} href="/#pdf-tools" onClick={()=>{setOpen(false);setQuery('');}}>PDF Tools</Link><Link prefetch={false} href="/#image-tools" onClick={()=>{setOpen(false);setQuery('');}}>Image Tools</Link><Link prefetch={false} href="/blog/" onClick={()=>setOpen(false)}>Blog</Link></nav></div></header>;
}

const badgeSize = 'block h-[34.56px] w-[160px] max-w-full object-contain';

const textDirectoryBadges = [
 { name: 'Zipora on Launchtory', href: 'https://launchtory.com/projects/zipora-online' },
 { name: 'ShowMySites', href: 'https://www.showmysites.com' },
] as const;
const directoryBadges = [
 { name: 'Featured on Twelve Tools', href: 'https://twelve.tools', image: 'https://twelve.tools/badge0-white.svg', width: 148, height: 40 },
 { name: 'SubmitFarm launch badge', href: 'https://submit-farm.vercel.app/products/zipora', image: 'https://submit-farm.vercel.app/api/badge/zipora?preview=1', width: 220, height: 48 },
 { name: 'Featured on SuperLaunch List', href: 'https://superlaunchlist.com?ref=https%3A%2F%2Fwww.zipora.online', image: 'https://superlaunchlist.com/badge.svg', width: 174, height: 42 },
 { name: 'Featured on Tools Rodeo', href: 'https://www.tools.rodeo', image: 'https://www.tools.rodeo/badge/tools-rodeo-badge-dark-33368f08.svg', width: 216, height: 64, title: 'Featured on Tools Rodeo' },
 { name: 'Zipora on ProductsFarm', href: 'https://productsfarm.com/product/zipora', image: 'https://productsfarm.com/api/badge/zipora', width: 220, height: 48 },
 { name: 'Million Dot Homepage', href: 'https://milliondothomepage.com/product/zipora', image: 'https://milliondothomepage.com/assets/images/badge-dark.png' },
 { name: 'Good AI Tools', href: 'https://goodaitools.com/ai/zipora', image: 'https://goodaitools.com/assets/images/badge-dark.png' },
 { name: 'Startup Benchmarks', href: 'https://startupbenchmarks.com/product/zipora', image: 'https://startupbenchmarks.com/assets/images/badge-dark.png' },
];
export function SiteFooter({textWordmark=false}:{textWordmark?:boolean}={}){const {setQuery}=useToolSearch();const toolPath=useToolPath();const companyPath=useCompanyPath();return <><AdSlot position="footer"/><footer className="zipora-footer" onClick={event=>{if((event.target as Element).closest('a'))setQuery('');}}><div className="footer-brand"><Link prefetch={false} href="/#top" aria-label="Zipora home" onClick={scrollBrandToTop}>{(textWordmark||toolPath||companyPath)?<span className="home-wordmark zipora-brand-lockup"><img src="/logo-small.webp" width={32} height={32} alt=""/>Zipora</span>:<Brand/>}</Link><p className="footer-maker">Made with ❤️ and diet coke <img src="/diet-coke.png" width={14} height={22} alt="" loading="lazy"/> by <a href="https://x.com/PreethamBhand14" target="_blank" rel="noopener noreferrer">Preetham</a></p></div><div className="footer-columns"><nav className="footer-tools" aria-label="All file tools">{(['PDF Tools','Image Tools','Other Tools'] as const).map(group=><section key={group}><h2>{group}</h2>{siteTools.filter(t=>t.group===group).map(t=><Link key={t.slug} href={`/${t.slug}/`}>{t.name}</Link>)}</section>)}</nav><section><h2>Company</h2><Link prefetch={false} href="/about/">About</Link><Link prefetch={false} href="/advertise/">Advertise</Link><Link prefetch={false} href="/contact/">Contact</Link><Link prefetch={false} href="/blog/">Blog</Link><a href="mailto:contact@zipora.online">contact@zipora.online</a><Link prefetch={false} href="/privacy-policy/">Privacy Policy</Link><Link prefetch={false} href="/security-and-privacy/">Security &amp; Privacy</Link><Link prefetch={false} href="/terms/">Terms</Link><Link prefetch={false} href="/compare/zipora-vs-ilovepdf/">Zipora vs iLovePDF</Link><Link prefetch={false} href="/compare/zipora-vs-removebg/">Zipora vs remove.bg</Link></section></div><div className="flex flex-wrap items-center justify-center gap-3 pt-6"><a href="https://www.producthunt.com/products/zipora-2?embed=true&utm_source=badge-featured&utm_medium=badge&utm_campaign=badge-zipora-2" target="_blank" rel="noopener noreferrer" className="block max-w-full"><img alt="Zipora - Free online tools for everyday digital tasks | Product Hunt" width={250} height={54} loading="lazy" decoding="async" src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=1309576&theme=light&t=1794205528363" className={badgeSize}/></a><a href="https://digivated.com/projects/listing/5be0bab3-4018-4a88-9042-af87848d7902" data-digivated-project="5be0bab3-4018-4a88-9042-af87848d7902" target="_blank" rel="noopener noreferrer" className="block max-w-full"><img src="https://digivated.com/badge/5be0bab3-4018-4a88-9042-af87848d7902?theme=dark" alt="Featured on Digivated" width={250} height={54} loading="lazy" decoding="async" className={badgeSize}/></a>{directoryBadges.map(badge => <a key={badge.name} href={badge.href} title={badge.title} target="_blank" rel="noopener noreferrer" className="block max-w-full"><img src={badge.image} alt={badge.name} width={badge.width} height={badge.height ?? 54} loading="lazy" className={badgeSize}/></a>)}{textDirectoryBadges.map(badge => <a key={badge.name} href={badge.href} target="_blank" rel="noopener noreferrer" className="inline-flex h-[34.56px] w-[160px] max-w-full items-center justify-center rounded-md border border-slate-300 bg-white px-2 text-center text-xs font-semibold text-slate-800 hover:bg-slate-100">{badge.name}</a>)}</div><div className="footer-bottom"><span>© 2026 Zipora</span><span>Free, no signup. Files are processed in your browser.</span><Link prefetch={false} href="/#tools">All tools<ArrowRight/></Link></div></footer></>;}
export function AdSlot(_props: { position: string }) { return null; }
