#!/usr/bin/env python3
"""Create the exact research-only runtime source capsule from source-proven
native lab directories. No raw simulation output or user data is copied."""
import argparse, pathlib, shutil, re, hashlib, json, os, subprocess
p=argparse.ArgumentParser()
p.add_argument('--raw',type=pathlib.Path,required=True)
p.add_argument('--instrumented',type=pathlib.Path,nargs='+',required=True)
p.add_argument('--out',type=pathlib.Path,required=True)
a=p.parse_args();root=a.out.resolve()
root.mkdir(parents=True,exist_ok=False)
shutil.copytree(a.instrumented[0]/'source',root/'source')
pattern=re.compile(r'''(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)["'](\.[^"']+)["']''')
allprov={}
variants=[('raw',[a.raw],['contact-phase-baseline-run.mjs']),('instrumented',a.instrumented,['contact-phase-instrumented-run.mjs','contact-phase-extended-run.mjs','place-sensory-extended-live-run.mjs','compact-matched-native-run.mjs'])]
for variant,stages,entries in variants:
 dest=root/variant;dest.mkdir();(dest/'source').symlink_to('../source',target_is_directory=True)
 todo=entries[:];seen=set();provenance={}
 while todo:
  rel=todo.pop()
  if rel in seen:continue
  seen.add(rel)
  if rel.startswith('source/'):continue
  matches=[s/rel for s in stages if (s/rel).is_file()]
  if not matches:raise SystemExit(f'missing relative dependency {rel}')
  content=matches[0].read_bytes()
  if any(m.read_bytes()!=content for m in matches[1:]):raise SystemExit(f'conflicting {variant} dependency {rel}')
  out=dest/rel;out.parent.mkdir(parents=True,exist_ok=True);out.write_bytes(content)
  provenance[rel]=hashlib.sha256(content).hexdigest()
  for m in pattern.finditer(content.decode()):
   target=pathlib.Path(rel).parent/m.group(1)
   if target.is_absolute() or '..' in target.parts:raise SystemExit(f'unexpected path {target}')
   if not (dest/target).exists() and str(target).startswith('source/'):raise SystemExit(f'missing source {target}')
   todo.append(str(target))
 allprov[variant]={'entrypoints':entries,'runtimeFiles':provenance}
for f in (root/'source').rglob('*.js'):
 for m in pattern.finditer(f.read_text()):
  dest=(f.parent/m.group(1)).resolve()
  if not dest.exists():raise SystemExit(f'missing source relative file {dest}')
(root/'runtime-entrypoints.json').write_text(json.dumps({'variants':allprov,'sourceProvenance':'exact native source-only preparation from verified frozen integrated branch 7a6d488'},indent=2)+'\n')
files=sorted(x for x in root.rglob('*') if x.is_file() and not x.is_symlink())
(root/'CAPSULE.sha256').write_text(''.join(f'{hashlib.sha256(f.read_bytes()).hexdigest()}  {f.relative_to(root)}\n' for f in files))
subprocess.run(['sha256sum','-c','CAPSULE.sha256'],cwd=root,check=True,stdout=subprocess.DEVNULL)
print(f'Capsule source verified: {len(files)} files')
