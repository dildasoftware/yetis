import { ApiError, getStudentPackages } from '../api/client';
import {
  networkFailure,
  offlineEnabled,
  pendingCards,
  pruneLessons,
  savedCards,
} from './offlineQueue';

export async function studentCards(student: string) {
  try {
    const cards = await getStudentPackages(student);
    await pruneLessons(
      student,
      cards.map((card) => card.package_id),
    ).catch(() => {});
    return pendingCards(student, cards);
  } catch (error) {
    if (error instanceof ApiError && [401, 403, 404].includes(error.status))
      await pruneLessons(student, []);
    if (networkFailure(error) && offlineEnabled()) {
      const cards = await savedCards(student);
      if (cards.length) return cards;
    }
    throw error;
  }
}
