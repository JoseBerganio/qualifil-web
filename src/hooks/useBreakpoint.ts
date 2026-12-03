import { useWindowDimensions } from 'react-native';

export type BreakpointTier = 'mobile' | 'tablet' | 'desktop';

export interface Breakpoint {
  tier: BreakpointTier;
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  width: number;
  height: number;
}

export function useBreakpoint(): Breakpoint {
  const { width, height } = useWindowDimensions();
  const tier: BreakpointTier = width < 768 ? 'mobile' : width < 1024 ? 'tablet' : 'desktop';
  return {
    tier,
    isMobile: tier === 'mobile',
    isTablet: tier === 'tablet',
    isDesktop: tier === 'desktop',
    width,
    height,
  };
}
