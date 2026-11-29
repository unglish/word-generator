"""Pair completed L outputs with the separately frozen early comparison."""
from pathlib import Path
import gzip
import json
from statistics import mean, stdev
import sys
root=Path(__file__).resolve().parent
initial=root/"development"
late=root/sys.argv[1]
compare={}
for target in ("production","control"):
    for profile in ("lexicon-bare","lexicon-default"):
        by_block=[]
        for b in range(15):
            name=f"{target}-{profile}-{b}"
            x=json.loads((initial/(name+".json")).read_text())
            y=json.loads((late/(name+".json")).read_text())
            assert x["seed"]==y["seed"] and x["reference"]==y["reference"] and x["count"]==y["count"]
            for arm in "ABC":
                assert x["arms"][arm]["checksum"]==y["arms"][arm]["checksum"], (name,arm)
                assert x["arms"][arm]["benchmarkChecksum"]==y["arms"][arm]["benchmarkChecksum"], (name,arm)
                def comparable(row):
                    return {k:v for k,v in row["arms"][arm]["counts"].items()
                            if not k.startswith(("late/", "preview/", "coverage/"))}
                assert comparable(x)==comparable(y), (name,arm)
            base={};alt={}
            for directory, collection in [(initial,base),(late,alt)]:
                data=gzip.decompress((directory/(name+".pairs.gz")).read_bytes()).splitlines()
                for line in data:
                    key,a,bb,c,*joint=json.loads(line)
                    if len(c["r"])==4:
                        collection[key]=(c,joint[0])
            assert base.keys()==alt.keys(), name
            deltas=[]
            for k,(c,j) in base.items():
                stable,l=alt[k]
                assert stable==c,(name,k)
                if j["i"] is not None and l["i"] is not None:
                    deltas.append(l["i"]-j["i"])
            by_block.append(dict(n=len(deltas),difference=mean(deltas),
                total=sum(deltas),rawProposalParity=y["arms"]["A"]["counts"]["late/rawAttemptParity"]))
        blocks=[b["difference"] for b in by_block]
        avg=mean(blocks)
        halfwidth=2.1447866879169273*stdev(blocks)/len(blocks)**0.5
        n=sum(b["n"] for b in by_block)
        compare[f"{target}/{profile}"]=dict(n=n,mean=sum(b["total"] for b in by_block)/n,
           interval=[avg-halfwidth,avg+halfwidth],rawProposalParity=sum(b["rawProposalParity"] for b in by_block),
           blocks=by_block)
(late/"versus-early.json").write_text(json.dumps(compare,indent=2)+"\n")
