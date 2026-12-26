/**
 * ホームに並べる、各ページへの入口。ホームは中身を持たず、探すものから答えのある所へつなぐだけにする
 * （ADR 0010）。飛び先の id がページにあることは tests/postbuild で確かめる。
 */
import { ROUTES, type TopicKey } from './routes';

export const ENTRANCES = {
  schedule: { upcoming: 'upcoming', quarters: 'quarters', months: 'months' },
  registration: {
    register: 'register',
    add: 'add',
    cancel: 'cancel',
    requirements: 'requirements',
  },
  classes: { periods: 'periods', lms: 'lms', syllabus: 'syllabus', timetable: 'timetable' },
  exams: { dates: 'dates', rules: 'exam-rules', makeup: 'makeup' },
  grades: {
    view: 'kyomu-web',
    certificates: 'certificates',
    tuition: 'tuition',
    notifications: 'notifications',
    contact: 'contact',
  },
  places: {
    ookayama: 'ookayama',
    suzukakedai: 'suzukakedai',
    tamachi: 'tamachi',
    shops: 'shops',
    codes: 'room-codes',
  },
} as const satisfies Record<TopicKey, Record<string, string>>;

export const entranceHref = (topic: TopicKey, id: string) => `${ROUTES[topic]}#${id}`;
