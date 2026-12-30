import { fetchArchive, readArchive } from './archive';
import { createCollector, type BuildOutput } from './collect';
import { archives, budgets, cacheDir, excludedMatches, outputDir, snapshotDate } from './config';
import { writeOutput } from './write-output';

function report({ files, indexSize, skipped, notes, stats }: BuildOutput) {
  for (const { id, reason } of skipped) console.warn(`Skipped invalid file ${id}: ${reason}`);
  for (const note of notes) console.warn(note);
  console.info(
    [
      `${String(files.size)} matches up to ${snapshotDate}`,
      `  result confirmed by replay: ${String(stats.replayed)}`,
      `  result from the official record: ${String(stats.official)}`,
      `  left out: ${String(stats.excluded)} contradictory, ${String(skipped.length)} invalid, ${String(stats.later)} after the snapshot`,
      `  largest match ${String(stats.largestMatch)} B, search index ${String(indexSize)} B (gzip)`,
    ].join('\n'),
  );
}

const collector = createCollector({ snapshotDate, excluded: excludedMatches, budgets });
for (const name of archives) readArchive(await fetchArchive(name, cacheDir), collector.add);
const output = collector.finish();
report(output);

if (output.failures.length > 0) {
  console.error(`Nothing was written:\n  ${output.failures.join('\n  ')}`);
  process.exitCode = 1;
} else {
  await writeOutput(outputDir, output);
}
