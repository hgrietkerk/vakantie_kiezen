import {
  Link as RouterLink, Navigate as RouterNavigate, useNavigate as useRouterNavigate, useParams,
  type LinkProps, type NavigateOptions, type NavigateProps,
} from 'react-router-dom';

// Links binnen één vakantie. De schermen schrijven /locatie/x; hier komt /v/<vakantie> ervoor.
// Voor de pagina's daarbuiten, zoals het overzicht, is er de gewone Link van react-router-dom.

function useBinnen() {
  const { vakantie } = useParams();
  return (pad: string) => (pad.startsWith('/') ? `/v/${vakantie}${pad === '/' ? '' : pad}` : pad);
}

export const Link = ({ to, ...rest }: Omit<LinkProps, 'to'> & { to: string }) => <RouterLink to={useBinnen()(to)} {...rest} />;

export const Navigate = ({ to, ...rest }: Omit<NavigateProps, 'to'> & { to: string }) => <RouterNavigate to={useBinnen()(to)} {...rest} />;

export function useNavigate() {
  const ga = useRouterNavigate();
  const binnen = useBinnen();
  return (pad: string, opties?: NavigateOptions) => void ga(binnen(pad), opties);
}
