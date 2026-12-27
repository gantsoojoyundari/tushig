import { motion, useIsPresent, type HTMLMotionProps } from 'framer-motion';

/** A screen layer that stops catching taps the moment it starts to leave. */
export function Layer({ style, ...rest }: HTMLMotionProps<'div'>) {
  const present = useIsPresent();
  return <motion.div {...rest} inert={!present} style={{ ...style, pointerEvents: present ? undefined : 'none' }} />;
}