// Navigation only: keep the full SEO, FAQ and how-to documents out of shared client bundles.
import { tools } from './tool-catalog';
import { utilityInfo } from './utility-catalog';
export const siteTools = tools.map(tool=>{
  const slug=tool.href.replaceAll('/',''),utility=utilityInfo(slug);
  const group=utility?(utility.family==='pdf'?'PDF Tools':utility.family==='image'?'Image Tools':'Other Tools'):(tool.name.includes('PDF')?'PDF Tools':/video|qr-code|json-|favicon|word-counter|url-encoder|uuid-/.test(slug)?'Other Tools':'Image Tools');
  return {slug,name:tool.name,group,description:tool.description,cardDescription:tool.description};
});
export const companyPaths=['/advertise/','/about/','/contact/','/privacy-policy/','/terms/','/security-and-privacy/'];
