/**
 * Design System — Re-exports all UI primitives for the BookMe Platform.
 * Components should import from here, but fallback imports from
 * components-animations.jsx are also available.
 */

export {
  Card3D, Card3DGlass, Card3DShine, Card3DSpotlight,
  Button3D, Button3DRipple,
  MotionWrapper, StaggerContainer, StaggerItem,
  GradientText, GlowText, TypewriterText,
  AnimatedCounter,
  ScrollReveal,
  BadgePremium, StatCard3D,
  ModalPremium,
  EmptyState,
  LoadingSpinner, SkeletonCard, SkeletonText,
} from './components-animations.jsx';
