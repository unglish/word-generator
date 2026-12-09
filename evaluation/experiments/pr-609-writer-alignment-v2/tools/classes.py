# Class detectors over an alignment tsv. usage: classes.py run.tsv [show]
import sys
V={'aɪ','aʊ','eɪ','i:','u','æ','ɑ','ɔ','ɔɪ','ə','əʊ','ɚ','ɛ','ɪ','ʊ','ʌ'}
CONS_LETTERS=set('bcdfghjklmnpqrstvwxz')
def load(path):
    out={}
    for line in open(path):
        w,a=line.rstrip('\n').split('\t')
        out[w]=[(p.split('=')[0],p.split('=')[1].split(' ')) for p in a.split('|')]
    return out
def c1(pairs):
    # consonant group ending in e, then a vowel pair spelled from a,e,i,u,y whose sound is not ə æ ʌ
    for (l,s),(l2,s2) in zip(pairs,pairs[1:]):
        if len(s)==1 and s[0] not in V and len(l)>=2 and l.endswith('e') and len(s2)>=1 and s2[0] in V and l2[0] in 'aeiuy' and s2[0] not in ('ə','æ','ʌ'):
            return True
    return False
def c2(pairs):
    # a consonant letter ends one group and starts the next, the first group being more than that letter,
    # and the first group's sound is not ɚ spelled with r (compound boundary under·rate)
    for (l,s),(l2,s2) in zip(pairs,pairs[1:]):
        x=l[-1]
        if x in CONS_LETTERS and x not in 'hwk' and l2[0]==x and len(l)>=2 and not (x=='r' and s[-1]=='ɚ'):
            # the first group's last letter spells no sound of its own: group of one sound not spelled by x alone
            if len(s)==1:
                return True
    return False
def c3(pairs):
    for i,(l,s) in enumerate(pairs):
        if s==['j'] and l.endswith('u') and i+1<len(pairs) and pairs[i+1][1][0]=='u' and 'u' not in pairs[i+1][0]: return True
    return False
def ti(pairs):
    for (l,s),(l2,s2) in zip(pairs,pairs[1:]):
        if l in ('ti','ci','si','ssi') and s==['ʃ'] or l in('ti','ci','si','ssi') and s==['ʒ']:
            if len(s2)==2 and s2[0] in V and s2[1] in V: return True
    return False
def badswap(pairs):
    for l,s in pairs:
        if len(l)==2 and len(s)==2 and not (s[0]=='ə' and s[1] in ('l','m','n')): return True
    return False
CLASSES={'c1_silent_e_digraph':c1,'c2_double_split':c2,'c3_u_j':c3,'ti_sounded_i':ti,'odd_swap':badswap}
if __name__=='__main__':
    data=load(sys.argv[1])
    show=sys.argv[2] if len(sys.argv)>2 else None
    for name,f in CLASSES.items():
        hits=[w for w,p in data.items() if f(p)]
        print(f'{name}\t{len(hits)}')
        if show==name:
            for w in hits: print('  ',w,'·'.join(f'{l}={" ".join(s)}' for l,s in data[w]))
