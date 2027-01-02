# Research archive inventory regression
The previous branch's exact Git tree name stream reached 1,292,538 bytes
(6,423 tracked paths), greater than Node's default synchronous Git stdout
buffer of 1 MiB. The initial whole root suite had 2,434 passing, six
failing, one skipped. All six failures were ENOBUFS in the four research
prepare-only/approved-guard source manifest invocations. Increasing the
bounded buffer exposed an identical buffer limit in the test's independent
Git inventory read. The fix carries a 64 MiB finite bound in those five
reads. It never truncates, ignores, filters or omits tracked artifacts,
still compares the complete HEAD and index path sets, still hashes every
file exactly, and still aborts if the actual list exceeds the bound.
No external reviewed receipt, runtime authority, approval, default, save,
or historical published ref changed. No test assertion was weakened.
The archived v1 physical/evidence-version comparison is exact against
the tested local committed snapshot (retained identity in this directory;
the historical parent research branch remains untouched).
On that exact committed test tree all 30 tests in the four affected
runner files passed, including the required external reviewed receipt
guards, all exact inventory assertions, and unaffected physical/evidence
contract checks. The same source and test patches are included in this
research checkpoint. Fresh full root-suite rerun is tracked separately.

The complete root test suite rerun on the local committed robustness
snapshot finished: 2,441 tests, 2,440 passed, zero failed, one skipped.
This is a complete root-source regression on the four runner fixes and
unchanged application sources; the new DNA module package and native
research host have their own complete verified test and replay evidence.
No historical reference or approval gate was altered.
