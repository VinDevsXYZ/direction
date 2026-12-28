set -e
D=/home/claude/direction/life;mkdir -p $D/a;rm -rf $D/a/*
npx esbuild src/main.js --bundle --minify --format=iife --target=es2020 --outfile=$D/a/app.js --log-level=error
cp web/*.webp $D/a/;cp web/nr.woff2 $D/a/;H=$(cat $D/a/* | sha1sum | cut -c1-8);mkdir -p $D/a/$H;mv $D/a/*.woff2 $D/a/*.webp $D/a/app.js $D/a/$H/;for i in $D/a/*;do [ "$i" = "$D/a/$H" ]||rm -rf "$i";done
python3 - $H $D <<'P'
import sys;h,d=sys.argv[1:];s=open('src/index.html').read().replace('__CSS__',open('src/style.css').read().replace('\n','')).replace('__A__',f'a/{h}/');open(d+'/index.html','w').write(s)
P
ls -la $D/a/$H | awk '{print $5,$9}'

rm -rf $D/fruit;cp -r /home/claude/direction/fruit $D/fruit;sed -i "s/An idea for OneThird by /By /g" $D/fruit/index.html $D/fruit/app.js;sed -i "s/fruit-/life-fruit-/" $D/fruit/sw.js;! grep -ril onethird $D/fruit
