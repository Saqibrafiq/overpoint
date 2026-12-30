import { notFound } from 'next/navigation';

/** Sends unknown paths to the translated not-found page instead of the framework's default. */
export default function UnknownPage() {
  notFound();
}
