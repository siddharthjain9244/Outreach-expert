'use client';

import { motion } from 'framer-motion';
import TimelineEvent from './TimelineEvent';

interface Event {
  id: number;
  outreach_id: number;
  event_type: string;
  metadata?: any;
  created_at: string;
}

interface OutreachTimelineProps {
  events: Event[];
}

export default function OutreachTimeline({ events }: OutreachTimelineProps) {
  if (events.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-lg border border-dashed border-slate-300 dark:border-slate-600 bg-slate-50 dark:bg-slate-900/20 p-8 text-center"
      >
        <p className="text-slate-600 dark:text-slate-400 text-sm">No activity yet</p>
        <p className="text-slate-500 dark:text-slate-500 text-xs mt-1">Activity will appear as you generate and send outreach</p>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial="hidden"
      animate="visible"
      variants={{
        hidden: { opacity: 0 },
        visible: {
          opacity: 1,
          transition: {
            staggerChildren: 0.05,
            delayChildren: 0
          }
        }
      }}
      className="relative"
    >
      <div>
        {events.map((event, index) => (
          <TimelineEvent
            key={event.id}
            event_type={event.event_type}
            created_at={event.created_at}
            metadata={event.metadata}
            index={index}
          />
        ))}
      </div>
    </motion.div>
  );
}
