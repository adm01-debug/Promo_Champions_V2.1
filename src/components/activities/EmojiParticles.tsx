import { motion } from 'framer-motion';

export const EmojiParticles = ({
  x,
  y,
  emoji,
}: {
  x: number;
  y: number;
  emoji: string;
}) => {
  return (
    <div className="fixed pointer-events-none z-9999" style={{ left: x, top: y }}>
      {[...Array(12)].map((_, i) => (
        <motion.div
          key={i}
          initial={{ scale: 0, x: 0, y: 0, opacity: 1 }}
          animate={{
            scale: [0, 1.5, 0],
            x: (Math.random() - 0.5) * 250,
            y: (Math.random() - 0.5) * 250,
            opacity: [1, 1, 0],
            rotate: Math.random() * 720,
          }}
          transition={{ duration: 0.8 + Math.random() * 0.4, ease: 'easeOut' }}
          className="absolute text-3xl drop-shadow-glow"
        >
          {emoji}
        </motion.div>
      ))}
    </div>
  );
};
