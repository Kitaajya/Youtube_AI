# -*- coding: utf-8 -*-
"""
在线算法刷题平台 · 题库种子生成器
--------------------------------
定义 100 道题（55 简单 / 30 中等 / 15 困难），每道题包含：
  text : 题面（题目描述 + 输入/输出格式）
  gen  : 基于 random 的随机测试用例生成器（打印一份输入）
  sol  : 参考解法（从 stdin 读入，向 stdout 输出标准答案）
  count: 每次提交随机生成的测试用例数（10~1000）

脚本会：
  1. 反复运行 gen / sol 校验每道题的生成器和参考解都能跑通；
  2. 用固定种子生成一份「示例输入 / 示例输出」拼进题面；
  3. 将 question_answer 以 JSON（{"gen":..., "sol":...}）写入 algorithm 表；
  4. 输出 sql/14_algorithm_bank.sql（可重复执行，按 question_no 覆盖）。

用法： python sql/algorithm_seed.py [--sql-only]
"""
import json
import os
import random
import subprocess
import sys

PROBLEMS = []


def add(no, title, diff, text, gen, sol, count=None):
    if count is None:
        count = 10 if diff == 1 else (15 if diff == 2 else 20)
    PROBLEMS.append({
        'no': no, 'title': title, 'diff': diff, 'text': text.strip(),
        'gen': gen.strip('\n'), 'sol': sol.strip('\n'), 'count': count,
    })


# ============================== 简单（55 题） ==============================

add(1, 'A+B问题', 1, """
题目描述：
输入两个整数 a 和 b，输出它们的和。

输入格式：
一行两个整数 a、b（-1000 ≤ a, b ≤ 1000）。

输出格式：
输出一个整数，表示 a + b 的值。
""", """
a=random.randint(-1000,1000)
b=random.randint(-1000,1000)
print(a,b)
""", """
a,b=map(int,sys.stdin.read().split())
print(a+b)
""")

add(2, '两数最大值', 1, """
题目描述：
输入两个整数，输出其中较大的一个。

输入格式：
一行两个整数 a、b（-1000 ≤ a, b ≤ 1000）。

输出格式：
输出一个整数，表示两数中的最大值。
""", """
print(random.randint(-1000,1000),random.randint(-1000,1000))
""", """
a,b=map(int,sys.stdin.read().split())
print(max(a,b))
""")

add(3, '三个数的最小值', 1, """
题目描述：
输入三个整数，输出其中最小的一个。

输入格式：
一行三个整数 a、b、c（-1000 ≤ a, b, c ≤ 1000）。

输出格式：
输出一个整数，表示最小值。
""", """
print(random.randint(-1000,1000),random.randint(-1000,1000),random.randint(-1000,1000))
""", """
a=map(int,sys.stdin.read().split())
print(min(a))
""")

add(4, '1到n的和', 1, """
题目描述：
给定正整数 n，计算 1 + 2 + ... + n 的值。

输入格式：
一个正整数 n（1 ≤ n ≤ 100000）。

输出格式：
输出一个整数，表示求和结果。
""", """
print(random.randint(1,100000))
""", """
n=int(sys.stdin.read())
print(n*(n+1)//2)
""")

add(5, 'n的阶乘', 1, """
题目描述：
给定非负整数 n，计算 n! = 1 × 2 × ... × n（规定 0! = 1）。

输入格式：
一个整数 n（0 ≤ n ≤ 12）。

输出格式：
输出一个整数，表示 n! 的值。
""", """
print(random.randint(0,12))
""", """
n=int(sys.stdin.read())
print(math.factorial(n))
""")

add(6, '判断偶数', 1, """
题目描述：
给定整数 n，判断它是否为偶数。

输入格式：
一个整数 n（-1000 ≤ n ≤ 1000）。

输出格式：
如果是偶数输出 Yes，否则输出 No。
""", """
print(random.randint(-1000,1000))
""", """
n=int(sys.stdin.read())
print('Yes' if n%2==0 else 'No')
""")

add(7, '判断素数', 1, """
题目描述：
给定正整数 n，判断它是否为素数（只能被 1 和自身整除且大于 1）。

输入格式：
一个整数 n（2 ≤ n ≤ 50000）。

输出格式：
如果是素数输出 Yes，否则输出 No。
""", """
print(random.randint(2,50000))
""", """
n=int(sys.stdin.read())
ok=n>=2
i=2
while i*i<=n:
    if n%i==0:
        ok=False
        break
    i+=1
print('Yes' if ok else 'No')
""")

add(8, '最大公约数', 1, """
题目描述：
输入两个正整数 a 和 b，求它们的最大公约数。

输入格式：
一行两个正整数 a、b（1 ≤ a, b ≤ 100000）。

输出格式：
输出一个整数，表示 a 和 b 的最大公约数。
""", """
print(random.randint(1,100000),random.randint(1,100000))
""", """
a,b=map(int,sys.stdin.read().split())
print(math.gcd(a,b))
""")

add(9, '最小公倍数', 1, """
题目描述：
输入两个正整数 a 和 b，求它们的最小公倍数。

输入格式：
一行两个正整数 a、b（1 ≤ a, b ≤ 1000）。

输出格式：
输出一个整数，表示 a 和 b 的最小公倍数。
""", """
print(random.randint(1,1000),random.randint(1,1000))
""", """
a,b=map(int,sys.stdin.read().split())
print(a*b//math.gcd(a,b))
""")

add(10, '数组最大值', 1, """
题目描述：
给定 n 个整数，输出其中的最大值。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-1000 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
输出一个整数，表示数组中的最大值。
""", """
n=random.randint(1,100)
a=[random.randint(-1000,1000) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
print(max(a))
""")

add(11, '数组最小值', 1, """
题目描述：
给定 n 个整数，输出其中的最小值。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-1000 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
输出一个整数，表示数组中的最小值。
""", """
n=random.randint(1,100)
a=[random.randint(-1000,1000) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
print(min(a))
""")

add(12, '数组求和', 1, """
题目描述：
给定 n 个整数，输出它们的总和。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-1000 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
输出一个整数，表示数组元素之和。
""", """
n=random.randint(1,100)
a=[random.randint(-1000,1000) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
print(sum(a))
""")

add(13, '数组平均值', 1, """
题目描述：
给定 n 个非负整数，求它们的平均值。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个整数（0 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出平均值，保留两位小数。
""", """
n=random.randint(1,50)
a=[random.randint(0,100) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
print('%.2f' % (sum(a)/n))
""")

add(14, '数组反转输出', 1, """
题目描述：
给定 n 个整数，将它们按相反的顺序输出。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个整数（-1000 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
一行输出反转后的 n 个整数，用空格分隔。
""", """
n=random.randint(1,50)
a=[random.randint(-1000,1000) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
print(*a[::-1])
""")

add(15, '统计正数个数', 1, """
题目描述：
给定 n 个整数，统计其中正数（大于 0）的个数。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出一个整数，表示正数的个数。
""", """
n=random.randint(1,100)
a=[random.randint(-100,100) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
print(sum(1 for x in a if x>0))
""")

add(16, '统计偶数个数', 1, """
题目描述：
给定 n 个整数，统计其中偶数的个数（0 也是偶数）。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出一个整数，表示偶数的个数。
""", """
n=random.randint(1,100)
a=[random.randint(-100,100) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
print(sum(1 for x in a if x%2==0))
""")

add(17, '数组极差', 1, """
题目描述：
给定 n 个整数，极差 = 最大值 - 最小值，求该数组的极差。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-1000 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
输出一个整数，表示极差。
""", """
n=random.randint(1,100)
a=[random.randint(-1000,1000) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
print(max(a)-min(a))
""")

add(18, '字符串长度', 1, """
题目描述：
给定一个只包含小写字母的字符串，输出它的长度。

输入格式：
一行一个字符串，长度 1~50。

输出格式：
输出一个整数，表示字符串长度。
""", """
n=random.randint(1,50)
print(''.join(random.choice('abcdefghijklmnopqrstuvwxyz') for _ in range(n)))
""", """
s=sys.stdin.read().strip()
print(len(s))
""")

add(19, '字符串反转', 1, """
题目描述：
给定一个只包含小写字母的字符串，输出反转后的字符串。

输入格式：
一行一个字符串，长度 1~50。

输出格式：
输出反转后的字符串。
""", """
n=random.randint(1,50)
print(''.join(random.choice('abcdefghijklmnopqrstuvwxyz') for _ in range(n)))
""", """
s=sys.stdin.read().strip()
print(s[::-1])
""")

add(20, '回文串判断', 1, """
题目描述：
如果一个字符串正着读和反着读完全相同，则称它为回文串。判断给定字符串是否为回文串。

输入格式：
一行一个只包含小写字母的字符串，长度 1~50。

输出格式：
如果是回文串输出 Yes，否则输出 No。
""", """
if random.random()<0.5:
    half=''.join(random.choice('abcdefghijklmnopqrstuvwxyz') for _ in range(random.randint(1,10)))
    mid=random.choice(['','a','b','c'])
    print(half+mid+half[::-1])
else:
    n=random.randint(2,20)
    print(''.join(random.choice('abcdefghijklmnopqrstuvwxyz') for _ in range(n)))
""", """
s=sys.stdin.read().strip()
print('Yes' if s==s[::-1] else 'No')
""")

add(21, '回文数判断', 1, """
题目描述：
如果一个整数正着读和反着读完全相同，则称它为回文数。判断给定非负整数是否为回文数。

输入格式：
一个整数 n（0 ≤ n ≤ 1000000000）。

输出格式：
如果是回文数输出 Yes，否则输出 No。
""", """
print(random.randint(0,1000000000))
""", """
s=sys.stdin.read().strip()
print('Yes' if s==s[::-1] else 'No')
""")

add(22, '数字各位之和', 1, """
题目描述：
给定一个非负整数 n，求它十进制表示中各位数字之和。

输入格式：
一个整数 n（0 ≤ n ≤ 1000000000）。

输出格式：
输出一个整数，表示各位数字之和。
""", """
print(random.randint(0,1000000000))
""", """
s=sys.stdin.read().strip()
print(sum(int(c) for c in s))
""")

add(23, '数字反转', 1, """
题目描述：
给定一个正整数 n，将它各位数字反转后输出（反转后的前导零需要去掉）。

输入格式：
一个正整数 n（1 ≤ n ≤ 1000000000）。

输出格式：
输出反转后的整数。
""", """
print(random.randint(1,1000000000))
""", """
s=sys.stdin.read().strip()
print(int(s[::-1]))
""")

add(24, '斐波那契数列第n项', 1, """
题目描述：
斐波那契数列定义为：F(1) = 1，F(2) = 1，F(n) = F(n-1) + F(n-2)（n ≥ 3）。求第 n 项。

输入格式：
一个整数 n（1 ≤ n ≤ 50）。

输出格式：
输出一个整数，表示 F(n)。
""", """
print(random.randint(1,50))
""", """
n=int(sys.stdin.read())
a,b=1,1
for _ in range(n-1):
    a,b=b,a+b
print(a)
""")

add(25, '判断闰年', 1, """
题目描述：
闰年的判定规则：能被 4 整除且不能被 100 整除，或者能被 400 整除的年份为闰年。判断给定年份是否为闰年。

输入格式：
一个整数 year（1 ≤ year ≤ 9999）。

输出格式：
如果是闰年输出 Yes，否则输出 No。
""", """
print(random.randint(1,9999))
""", """
y=int(sys.stdin.read())
ok=(y%4==0 and y%100!=0) or y%400==0
print('Yes' if ok else 'No')
""")

add(26, '平方和', 1, """
题目描述：
计算 1² + 2² + ... + n² 的值。

输入格式：
一个整数 n（1 ≤ n ≤ 1000）。

输出格式：
输出一个整数，表示平方和。
""", """
print(random.randint(1,1000))
""", """
n=int(sys.stdin.read())
print(n*(n+1)*(2*n+1)//6)
""")

add(27, '数组第二大值', 1, """
题目描述：
给定 n 个互不相同的整数，求其中第二大的数。

输入格式：
第一行一个整数 n（2 ≤ n ≤ 50）。
第二行 n 个互不相同的整数（-1000 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
输出一个整数，表示第二大的数。
""", """
n=random.randint(2,50)
a=random.sample(range(-1000,1001),n)
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
a.sort()
print(a[-2])
""")

add(28, '数组去重计数', 1, """
题目描述：
给定 n 个整数，统计其中不同整数的个数（重复出现的只算一次）。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个整数（1 ≤ 每个数 ≤ 20），用空格分隔。

输出格式：
输出一个整数，表示不同整数的个数。
""", """
n=random.randint(1,50)
a=[random.randint(1,20) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
print(len(set(a)))
""")

add(29, '数组升序排序', 1, """
题目描述：
给定 n 个整数，将它们按从小到大的顺序输出。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个整数（-1000 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
一行输出排序后的 n 个整数，用空格分隔。
""", """
n=random.randint(1,50)
a=[random.randint(-1000,1000) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
a.sort()
print(*a)
""")

add(30, '查找元素位置', 1, """
题目描述：
给定 n 个整数和待查找的整数 x，输出 x 第一次出现的位置（从 1 开始编号）；如果不存在，输出 -1。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 30）。
第二行 n 个整数（1 ≤ 每个数 ≤ 50），用空格分隔。
第三行一个整数 x（1 ≤ x ≤ 50）。

输出格式：
输出一个整数，表示 x 第一次出现的位置，不存在输出 -1。
""", """
n=random.randint(1,30)
a=[random.randint(1,50) for _ in range(n)]
print(n)
print(*a)
print(random.randint(1,50))
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
x=int(d[1+n])
print(a.index(x)+1 if x in a else -1)
""")

add(31, '统计元素出现次数', 1, """
题目描述：
给定 n 个整数和整数 x，统计 x 在数组中出现的次数。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个整数（1 ≤ 每个数 ≤ 30），用空格分隔。
第三行一个整数 x（1 ≤ x ≤ 30）。

输出格式：
输出一个整数，表示 x 出现的次数。
""", """
n=random.randint(1,50)
a=[random.randint(1,30) for _ in range(n)]
print(n)
print(*a)
print(random.randint(1,30))
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
x=int(d[1+n])
print(a.count(x))
""")

add(32, '鸡兔同笼', 1, """
题目描述：
笼子里有若干只鸡和兔，已知总头数为 h，总脚数为 f。鸡有 2 只脚，兔有 4 只脚，求鸡和兔各有多少只。数据保证有非负整数解。

输入格式：
一行两个整数 h 和 f（0 ≤ h ≤ 100，0 ≤ f ≤ 400）。

输出格式：
一行输出两个整数，依次为鸡的只数和兔的只数，用空格分隔。
""", """
c=random.randint(0,50)
r=random.randint(0,50)
print(c+r,2*c+4*r)
""", """
h,f=map(int,sys.stdin.read().split())
r=(f-2*h)//2
print(h-r,r)
""")

add(33, '三角形判断', 1, """
题目描述：
给定三条边的长度 a、b、c，判断它们能否构成一个非退化的三角形（任意两边之和大于第三边）。

输入格式：
一行三个正整数 a、b、c（1 ≤ a, b, c ≤ 100）。

输出格式：
能构成三角形输出 Yes，否则输出 No。
""", """
print(random.randint(1,100),random.randint(1,100),random.randint(1,100))
""", """
a,b,c=sorted(map(int,sys.stdin.read().split()))
print('Yes' if a+b>c else 'No')
""")

add(34, '矩形面积与周长', 1, """
题目描述：
给定矩形的长 w 和宽 h，求它的面积与周长。

输入格式：
一行两个正整数 w、h（1 ≤ w, h ≤ 1000）。

输出格式：
一行输出两个整数，依次为面积和周长，用空格分隔。
""", """
print(random.randint(1,1000),random.randint(1,1000))
""", """
w,h=map(int,sys.stdin.read().split())
print(w*h,2*(w+h))
""")

add(35, '平方根整数部分', 1, """
题目描述：
给定非负整数 n，求 ⌊√n⌋，即 n 的算术平方根的整数部分。

输入格式：
一个整数 n（0 ≤ n ≤ 1000000000）。

输出格式：
输出一个整数，表示 ⌊√n⌋。
""", """
print(random.randint(0,1000000000))
""", """
n=int(sys.stdin.read())
print(math.isqrt(n))
""")

add(36, '统计能被3整除的数的个数', 1, """
题目描述：
给定 n 个整数，统计其中能被 3 整除的数的个数。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出一个整数，表示能被 3 整除的数的个数。
""", """
n=random.randint(1,100)
a=[random.randint(-100,100) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
print(sum(1 for x in a if x%3==0))
""")

add(37, '1到n的奇数之和', 1, """
题目描述：
计算 1 到 n 之间所有奇数的和。

输入格式：
一个整数 n（1 ≤ n ≤ 10000）。

输出格式：
输出一个整数，表示所有奇数的和。
""", """
print(random.randint(1,10000))
""", """
n=int(sys.stdin.read())
k=(n+1)//2
print(k*k)
""")

add(38, 'n个数的乘积', 1, """
题目描述：
给定 n 个正整数，输出它们的乘积。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 5）。
第二行 n 个正整数（1 ≤ 每个数 ≤ 10），用空格分隔。

输出格式：
输出一个整数，表示乘积。
""", """
n=random.randint(1,5)
a=[random.randint(1,10) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
p=1
for x in a:
    p*=x
print(p)
""")

add(39, '统计字符串中的数字字符个数', 1, """
题目描述：
给定一个由小写字母和数字组成的字符串，统计其中数字字符（0~9）的个数。

输入格式：
一行一个字符串，长度 1~50，只包含小写字母和数字。

输出格式：
输出一个整数，表示数字字符的个数。
""", """
n=random.randint(1,50)
print(''.join(random.choice('abcdefghijklmnopqrstuvwxyz0123456789') for _ in range(n)))
""", """
s=sys.stdin.read().strip()
print(sum(1 for ch in s if ch.isdigit()))
""")

add(40, '删除字符串中的空格', 1, """
题目描述：
给定一个由小写字母和空格组成的字符串，删除其中所有空格后输出。

输入格式：
一行字符串，包含 2~6 个小写单词，单词之间用一个空格分隔。

输出格式：
输出删除所有空格后的字符串。
""", """
k=random.randint(2,6)
print(' '.join(''.join(random.choice('abcdefghijklmnopqrstuvwxyz') for _ in range(random.randint(1,6))) for _ in range(k)))
""", """
s=sys.stdin.read().strip()
print(s.replace(' ',''))
""")

add(41, '字符串首字母大写', 1, """
题目描述：
给定一个全小写的英文单词，将它的首字母变成大写后输出，其余字母保持不变。

输入格式：
一行一个全小写字母组成的单词，长度 1~20。

输出格式：
输出首字母大写后的单词。
""", """
n=random.randint(1,20)
print(''.join(random.choice('abcdefghijklmnopqrstuvwxyz') for _ in range(n)))
""", """
s=sys.stdin.read().strip()
print(s[0].upper()+s[1:])
""")

add(42, '数组循环右移一位', 1, """
题目描述：
给定 n 个整数，将数组循环右移一位：最后一个元素移到最前面，其余元素依次后移。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 30）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
一行输出移动后的数组，用空格分隔。
""", """
n=random.randint(1,30)
a=[random.randint(-100,100) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
print(*([a[-1]]+a[:-1]))
""")

add(43, '两个数之间的偶数和', 1, """
题目描述：
给定两个非负整数 L 和 R（L ≤ R），求闭区间 [L, R] 中所有偶数的和。

输入格式：
一行两个整数 L、R（0 ≤ L ≤ R ≤ 10000）。

输出格式：
输出一个整数，表示区间中偶数的和。
""", """
l=random.randint(0,5000)
r=random.randint(l,10000)
print(l,r)
""", """
l,r=map(int,sys.stdin.read().split())
print(sum(x for x in range(l,r+1) if x%2==0))
""")

add(44, '数组元素加倍', 1, """
题目描述：
给定 n 个整数，把每个元素都乘以 2 后输出。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 30）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
一行输出加倍后的 n 个整数，用空格分隔。
""", """
n=random.randint(1,30)
a=[random.randint(-100,100) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
print(*(x*2 for x in a))
""")

add(45, '完全平方数判断', 1, """
题目描述：
如果一个整数是某个整数的平方，则称它为完全平方数（0 也是完全平方数）。判断给定整数是否为完全平方数。

输入格式：
一个整数 n（0 ≤ n ≤ 1000000000）。

输出格式：
如果是完全平方数输出 Yes，否则输出 No。
""", """
print(random.randint(0,1000000000))
""", """
n=int(sys.stdin.read())
r=math.isqrt(n)
print('Yes' if r*r==n else 'No')
""")

add(46, '统计单词个数', 1, """
题目描述：
给定一行由小写字母单词组成的句子，单词之间用一个空格分隔，统计单词的个数。

输入格式：
一行字符串，包含 1~10 个小写单词，单词之间用一个空格分隔。

输出格式：
输出一个整数，表示单词个数。
""", """
k=random.randint(1,10)
print(' '.join(''.join(random.choice('abcdefghijklmnopqrstuvwxyz') for _ in range(random.randint(1,6))) for _ in range(k)))
""", """
print(len(sys.stdin.read().split()))
""")

add(47, 'n的位数', 1, """
题目描述：
给定一个正整数 n，输出它的十进制位数。

输入格式：
一个正整数 n（1 ≤ n ≤ 999999999）。

输出格式：
输出一个整数，表示 n 的位数。
""", """
print(random.randint(1,999999999))
""", """
print(len(sys.stdin.read().strip()))
""")

add(48, '最大字符', 1, """
题目描述：
给定一个只包含小写字母的字符串，输出其中按字典序最大的字符。

输入格式：
一行一个字符串，长度 1~30，只包含小写字母。

输出格式：
输出一个字符，表示字典序最大的字符。
""", """
n=random.randint(1,30)
print(''.join(random.choice('abcdefghijklmnopqrstuvwxyz') for _ in range(n)))
""", """
print(max(sys.stdin.read().strip()))
""")

add(49, '比较两个字符串是否相等', 1, """
题目描述：
给定两个只包含小写字母的字符串，判断它们是否完全相同。

输入格式：
第一行一个字符串 s，第二行一个字符串 t（长度均为 1~20）。

输出格式：
如果两个字符串相等输出 Yes，否则输出 No。
""", """
n=random.randint(1,12)
s=''.join(random.choice('abcdefghijklmnopqrstuvwxyz') for _ in range(n))
if random.random()<0.5:
    t=s
else:
    t=''.join(random.choice('abcdefghijklmnopqrstuvwxyz') for _ in range(n))
    if t==s:
        t=t[:-1]+random.choice([c for c in 'abcdefghijklmnopqrstuvwxyz' if c!=t[-1]])
print(s)
print(t)
""", """
lines=sys.stdin.read().splitlines()
print('Yes' if lines[0]==lines[1] else 'No')
""")

add(50, '统计元音字母个数', 1, """
题目描述：
给定一个只包含小写字母的字符串，统计其中元音字母 a、e、i、o、u 出现的总次数。

输入格式：
一行一个字符串，长度 1~50，只包含小写字母。

输出格式：
输出一个整数，表示元音字母的个数。
""", """
n=random.randint(1,50)
print(''.join(random.choice('abcdefghijklmnopqrstuvwxyz') for _ in range(n)))
""", """
s=sys.stdin.read().strip()
print(sum(1 for ch in s if ch in 'aeiou'))
""")

add(51, '2的幂判断', 1, """
题目描述：
如果一个正整数可以表示为 2 的整数次幂（2^0 = 1, 2^1 = 2, 2^2 = 4 ...），则称它为 2 的幂。判断给定正整数是否为 2 的幂。

输入格式：
一个正整数 n（1 ≤ n ≤ 1000000000）。

输出格式：
如果是 2 的幂输出 Yes，否则输出 No。
""", """
if random.random()<0.4:
    print(2**random.randint(0,29))
else:
    print(random.randint(1,1000000000))
""", """
n=int(sys.stdin.read())
print('Yes' if n>0 and (n&(n-1))==0 else 'No')
""")

add(52, '统计小于平均值的元素个数', 1, """
题目描述：
给定 n 个正整数，计算它们的平均值，统计有多少个元素严格小于平均值。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个正整数（1 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出一个整数，表示严格小于平均值的元素个数。
""", """
n=random.randint(1,50)
a=[random.randint(1,100) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
tot=sum(a)
print(sum(1 for x in a if x*n<tot))
""")

add(53, '数组相邻元素之和', 1, """
题目描述：
给定 n 个整数，输出相邻两个元素之和，共 n-1 个数。

输入格式：
第一行一个整数 n（2 ≤ n ≤ 30）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
一行输出 n-1 个整数，第 i 个数为 a[i] + a[i+1]，用空格分隔。
""", """
n=random.randint(2,30)
a=[random.randint(-100,100) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
print(*(a[i]+a[i+1] for i in range(n-1)))
""")

add(54, '字符串转小写', 1, """
题目描述：
给定一个由大小写英文字母组成的字符串，将其中的所有大写字母转换为小写字母后输出。

输入格式：
一行一个字符串，长度 1~30，只包含英文字母。

输出格式：
输出转换后的字符串。
""", """
import string
n=random.randint(1,30)
print(''.join(random.choice(string.ascii_letters) for _ in range(n)))
""", """
print(sys.stdin.read().strip().lower())
""")

add(55, '数组中负数的和', 1, """
题目描述：
给定 n 个整数，求其中所有负数（小于 0 的数）的和。如果数组中没有负数，输出 0。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出一个整数，表示所有负数的和。
""", """
n=random.randint(1,100)
a=[random.randint(-100,100) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0])
a=list(map(int,d[1:1+n]))
print(sum(x for x in a if x<0))
""")

# ============================== 中等（30 题：56~85） ==============================

add(56, '二分查找', 1 + 1, """
题目描述：
给定一个严格升序排列的整数数组 a 和一个目标值 x，使用二分查找找出 x 在数组中的下标（下标从 0 开始）。如果不存在，输出 -1。

输入格式：
第一行两个整数 n 和 x（1 ≤ n ≤ 30）。
第二行 n 个严格递增的整数（0 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出 x 在数组中的下标，不存在输出 -1。
""", """
n=random.randint(5,30)
a=sorted(random.sample(range(0,100),n))
x=random.choice(a) if random.random()<0.7 else random.randint(0,100)
print(n,x)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0]); x=int(d[1]); a=list(map(int,d[2:2+n]))
lo,hi=0,n-1; ans=-1
while lo<=hi:
    mid=(lo+hi)//2
    if a[mid]==x:
        ans=mid
        break
    if a[mid]<x:
        lo=mid+1
    else:
        hi=mid-1
print(ans)
""")

add(57, '两数之和的对数', 2, """
题目描述：
给定 n 个整数和一个目标值 target，统计有多少对下标 (i, j) 满足 i < j 且 a[i] + a[j] = target。

输入格式：
第一行两个整数 n 和 target（1 ≤ n ≤ 40，-40 ≤ target ≤ 40）。
第二行 n 个整数（-20 ≤ 每个数 ≤ 20），用空格分隔。

输出格式：
输出一个整数，表示满足条件的下标对数量。
""", """
n=random.randint(5,40)
a=[random.randint(-20,20) for _ in range(n)]
t=random.randint(-20,20)
print(n,t)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0]); t=int(d[1]); a=list(map(int,d[2:2+n]))
cnt=0
for i in range(n):
    for j in range(i+1,n):
        if a[i]+a[j]==t:
            cnt+=1
print(cnt)
""")

add(58, '逆序对个数', 2, """
题目描述：
对于数组 a，如果 i < j 且 a[i] > a[j]，则称 (i, j) 为一个逆序对。给定互不相同的 n 个整数，求逆序对的总数。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 60）。
第二行 n 个互不相同的整数（1 ≤ 每个数 ≤ 200），用空格分隔。

输出格式：
输出一个整数，表示逆序对的个数。
""", """
n=random.randint(5,60)
a=random.sample(range(1,200),n)
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0]); a=list(map(int,d[1:1+n]))
cnt=0
for i in range(n):
    for j in range(i+1,n):
        if a[i]>a[j]:
            cnt+=1
print(cnt)
""")

add(59, '最长公共前缀', 2, """
题目描述：
给定 n 个只包含小写字母的字符串，求它们的最长公共前缀。如果不存在公共前缀，输出「无」。

输入格式：
第一行一个整数 n（2 ≤ n ≤ 6）。
接下来 n 行，每行一个字符串，长度 1~8。

输出格式：
输出最长公共前缀；若不存在公共前缀，输出 无。
""", """
n=random.randint(2,6)
ws=[''.join(random.choice('abcdefghijklmnopqrstuvwxyz') for _ in range(random.randint(1,8))) for _ in range(n)]
print(n)
for w in ws: print(w)
""", """
d=sys.stdin.read().split()
n=int(d[0]); ws=d[1:1+n]
p=ws[0]
for w in ws[1:]:
    while not w.startswith(p):
        p=p[:-1]
print(p if p else '无')
""")

add(60, '有效的括号', 2, """
题目描述：
给定一个只由 ( ) [ ] { } 六种字符组成的字符串，判断括号是否有效。有效需满足：左括号必须用相同类型的右括号闭合，且左括号必须以正确的顺序闭合。

输入格式：
一行一个字符串，长度为偶数（2 ≤ 长度 ≤ 30）。

输出格式：
如果括号有效输出 Yes，否则输出 No。
""", """
n=random.randint(1,15)*2
print(''.join(random.choice('()[]{}') for _ in range(n)))
""", """
s=sys.stdin.read().strip()
pairs={')':'(',']':'[','}':'{'}
st=[]
ok=True
for ch in s:
    if ch in '([{':
        st.append(ch)
    else:
        if not st or st[-1]!=pairs[ch]:
            ok=False
            break
        st.pop()
print('Yes' if ok and not st else 'No')
""")

add(61, '合并两个有序数组', 2, """
题目描述：
给定两个按非递减顺序排列的整数数组 a 和 b，将它们合并为一个仍然非递减的有序数组并输出。

输入格式：
第一行两个整数 n、m（1 ≤ n, m ≤ 20）。
第二行 n 个整数，表示数组 a。
第三行 m 个整数，表示数组 b。

输出格式：
一行输出合并后的 n+m 个整数，用空格分隔。
""", """
n=random.randint(1,20); m=random.randint(1,20)
a=sorted(random.randint(-50,50) for _ in range(n))
b=sorted(random.randint(-50,50) for _ in range(m))
print(n,m)
print(*a)
print(*b)
""", """
d=sys.stdin.read().split()
n=int(d[0]); m=int(d[1])
a=list(map(int,d[2:2+n])); b=list(map(int,d[2+n:2+n+m]))
print(*(sorted(a+b)))
""")

add(62, '数组循环右移k位', 2, """
题目描述：
给定 n 个整数和一个非负整数 k，将数组循环右移 k 位后输出。例如 [1,2,3,4,5] 右移 2 位得到 [4,5,1,2,3]。

输入格式：
第一行两个整数 n、k（1 ≤ n ≤ 30，0 ≤ k ≤ 50）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
一行输出循环右移后的数组，用空格分隔。
""", """
n=random.randint(1,30); k=random.randint(0,50)
a=[random.randint(-100,100) for _ in range(n)]
print(n,k)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0]); k=int(d[1]); a=list(map(int,d[2:2+n]))
k%=n
print(*(a[-k:]+a[:-k] if k else a))
""")

add(63, '多数元素', 2, """
题目描述：
给定一个长度为奇数的整数数组，其中有一个数出现的次数严格超过数组长度的一半，求这个数。

输入格式：
第一行一个奇数 n（3 ≤ n ≤ 31）。
第二行 n 个整数（1 ≤ 每个数 ≤ 20），用空格分隔。

输出格式：
输出出现次数超过一半的那个数。
""", """
n=random.choice([9,11,13,15,17])
m=random.randint(1,20)
cnt=random.randint(n//2+1,n)
others=[random.choice([x for x in range(1,21) if x!=m]) for _ in range(n-cnt)]
a=[m]*cnt+others
random.shuffle(a)
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0]); a=list(map(int,d[1:1+n]))
a.sort()
print(a[n//2])
""")

add(64, '缺失的数字', 2, """
题目描述：
给定 n 个互不相同的整数，它们是从 1 到 n+1 这 n+1 个整数中去掉一个数后剩下的。求被去掉的那个数。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个整数（1 ≤ 每个数 ≤ n+1），用空格分隔。

输出格式：
输出缺失的那个整数。
""", """
n=random.randint(5,50)
missing=random.randint(1,n+1)
a=[x for x in range(1,n+2) if x!=missing]
random.shuffle(a)
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0]); a=list(map(int,d[1:1+n]))
print(sum(range(1,n+2))-sum(a))
""")

add(65, '移动零', 2, """
题目描述：
给定 n 个整数，将所有 0 移动到数组末尾，同时保持非零元素的相对顺序不变，输出移动后的数组。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 30）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
一行输出移动后的数组，用空格分隔。
""", """
n=random.randint(5,30)
a=[0 if random.random()<0.3 else random.randint(-50,50) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0]); a=list(map(int,d[1:1+n]))
nz=[x for x in a if x!=0]
print(*(nz+[0]*(n-len(nz))))
""")

add(66, '最大子数组和', 2, """
题目描述：
给定 n 个整数，找到一个具有最大和的连续子数组（至少包含一个元素），输出这个最大和。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 40）。
第二行 n 个整数（-50 ≤ 每个数 ≤ 50），用空格分隔。

输出格式：
输出一个整数，表示最大连续子数组的和。
""", """
n=random.randint(1,40)
a=[random.randint(-50,50) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0]); a=list(map(int,d[1:1+n]))
best=cur=a[0]
for x in a[1:]:
    cur=max(x,cur+x)
    best=max(best,cur)
print(best)
""")

add(67, '爬楼梯', 2, """
题目描述：
楼梯共有 n 阶，每次可以向上爬 1 阶或 2 阶，问爬到顶层共有多少种不同的方法。

输入格式：
一个整数 n（1 ≤ n ≤ 30）。

输出格式：
输出一个整数，表示不同的方法数。
""", """
print(random.randint(1,30))
""", """
n=int(sys.stdin.read())
a,b=1,1
for _ in range(n):
    a,b=b,a+b
print(a)
""")

add(68, '零钱兑换方案数', 2, """
题目描述：
给定 n 种面值的硬币（每种硬币数量无限）和一个总金额 amount，求凑出该金额的硬币组合方案数。组合不计顺序，例如 1+2 与 2+1 视为同一种方案。

输入格式：
第一行两个整数 n 和 amount（1 ≤ n ≤ 4，1 ≤ amount ≤ 50）。
第二行 n 个互不相同的硬币面值（1 ≤ 面值 ≤ 10），用空格分隔。

输出格式：
输出一个整数，表示方案数。
""", """
n=random.randint(1,4)
coins=sorted(random.sample(range(1,11),n))
amount=random.randint(1,50)
print(n,amount)
print(*coins)
""", """
d=sys.stdin.read().split()
n=int(d[0]); amount=int(d[1]); coins=list(map(int,d[2:2+n]))
dp=[0]*(amount+1)
dp[0]=1
for c in coins:
    for x in range(c,amount+1):
        dp[x]+=dp[x-c]
print(dp[amount])
""")

add(69, '矩阵转置', 2, """
题目描述：
给定一个 m 行 n 列的矩阵，输出它的转置矩阵（n 行 m 列）。

输入格式：
第一行两个整数 m、n（1 ≤ m, n ≤ 6）。
接下来 m 行，每行 n 个整数（1 ≤ 每个数 ≤ 99），用空格分隔。

输出格式：
输出转置后的矩阵，共 n 行，每行 m 个整数，用空格分隔。
""", """
m=random.randint(1,6); n=random.randint(1,6)
print(m,n)
for _ in range(m):
    print(*[random.randint(1,99) for _ in range(n)])
""", """
d=sys.stdin.read().split()
m=int(d[0]); n=int(d[1]); vals=list(map(int,d[2:2+m*n]))
mat=[vals[i*n:(i+1)*n] for i in range(m)]
for j in range(n):
    print(' '.join(str(mat[i][j]) for i in range(m)))
""")

add(70, '矩阵主对角线元素之和', 2, """
题目描述：
给定一个 n×n 的矩阵，求其主对角线上所有元素的和（即第 i 行第 i 列的元素，i 从 1 开始）。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 8）。
接下来 n 行，每行 n 个整数（1 ≤ 每个数 ≤ 99），用空格分隔。

输出格式：
输出一个整数，表示主对角线元素之和。
""", """
n=random.randint(1,8)
print(n)
for _ in range(n):
    print(*[random.randint(1,99) for _ in range(n)])
""", """
d=sys.stdin.read().split()
n=int(d[0]); vals=list(map(int,d[1:1+n*n]))
print(sum(vals[i*n+i] for i in range(n)))
""")

add(71, '杨辉三角第n行', 2, """
题目描述：
杨辉三角（帕斯卡三角）第 1 行为 1，之后每一行的每个数等于它上方两数之和，每行两端都是 1。给定 n，输出杨辉三角的第 n 行。

输入格式：
一个整数 n（1 ≤ n ≤ 15）。

输出格式：
一行输出第 n 行的所有数，用空格分隔。
""", """
print(random.randint(1,15))
""", """
n=int(sys.stdin.read())
row=[1]
for _ in range(n-1):
    row=[1]+[row[i]+row[i-1] for i in range(1,len(row))]+[1]
print(*row)
""")

add(72, '最长连续递增子序列长度', 2, """
题目描述：
给定 n 个整数，求最长的一段连续且严格递增的子数组的长度。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个整数（1 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出一个整数，表示最长连续递增段的长度。
""", """
n=random.randint(1,50)
a=[random.randint(1,100) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0]); a=list(map(int,d[1:1+n]))
best=cur=1
for i in range(1,n):
    cur=cur+1 if a[i]>a[i-1] else 1
    if cur>best:
        best=cur
print(best)
""")

add(73, '两个数组的交集', 2, """
题目描述：
给定两个整数数组 a 和 b，求它们的交集，交集中的元素需要去重并按升序排列。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 15），第二行 n 个整数（1 ≤ 每个数 ≤ 20）。
第三行一个整数 m（1 ≤ m ≤ 15），第四行 m 个整数（1 ≤ 每个数 ≤ 20）。

输出格式：
一行输出去重升序后的交集元素，用空格分隔；若交集为空则输出空行。
""", """
n=random.randint(1,15); m=random.randint(1,15)
a=[random.randint(1,20) for _ in range(n)]
b=[random.randint(1,20) for _ in range(m)]
print(n); print(*a); print(m); print(*b)
""", """
d=sys.stdin.read().split()
n=int(d[0]); a=list(map(int,d[1:1+n]))
m=int(d[1+n]); b=list(map(int,d[2+n:2+n+m]))
print(*sorted(set(a)&set(b)))
""")

add(74, '出现次数最多的数', 2, """
题目描述：
给定 n 个整数，求其中出现次数最多的数及其出现次数。若多个数出现次数并列最多，取数值最小的那个。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 40）。
第二行 n 个整数（1 ≤ 每个数 ≤ 10），用空格分隔。

输出格式：
一行输出两个整数，依次为出现次数最多的数和它的出现次数，用空格分隔。
""", """
n=random.randint(5,40)
a=[random.randint(1,10) for _ in range(n)]
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0]); a=list(map(int,d[1:1+n]))
cnt={}
for x in a:
    cnt[x]=cnt.get(x,0)+1
best=min(cnt,key=lambda k:(-cnt[k],k))
print(best,cnt[best])
""")

add(75, '字符串压缩', 2, """
题目描述：
使用字符重复的次数来压缩字符串：连续相同的字符 c 连续出现 k 次，若 k = 1 则只输出 c，否则输出 c 后紧跟数字 k。例如 aabbbcc 压缩为 a2b3c2。

输入格式：
一行一个只包含小写字母的字符串，长度 1~30。

输出格式：
输出压缩后的字符串。
""", """
n=random.randint(1,30)
print(''.join(random.choice('abcd') for _ in range(n)))
""", """
s=sys.stdin.read().strip()
out=[]; i=0
while i<len(s):
    j=i
    while j<len(s) and s[j]==s[i]:
        j+=1
    c=j-i
    out.append(s[i]+(str(c) if c>1 else ''))
    i=j
print(''.join(out))
""")

add(76, '第一个不重复的字符', 2, """
题目描述：
给定一个只包含小写字母的字符串，找出第一个只出现一次的字符。如果不存在这样的字符，输出 -1。

输入格式：
一行一个字符串，长度 1~20，只包含小写字母。

输出格式：
输出第一个不重复的字符；若不存在，输出 -1。
""", """
n=random.randint(5,20)
print(''.join(random.choice('abcdef') for _ in range(n)))
""", """
s=sys.stdin.read().strip()
ans=-1
for ch in s:
    if s.count(ch)==1:
        ans=ch
        break
print(ans)
""")

add(77, '区间合并', 2, """
题目描述：
给定 n 个整数区间 [l, r]，将所有有重叠（端点相交也算重叠）的区间合并，输出合并后区间的个数。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 15）。
接下来 n 行，每行两个整数 l、r（1 ≤ l ≤ r ≤ 50）。

输出格式：
输出一个整数，表示合并后区间的个数。
""", """
n=random.randint(1,15)
segs=[]
for _ in range(n):
    l=random.randint(1,30)
    segs.append((l,l+random.randint(0,10)))
print(n)
for l,r in segs:
    print(l,r)
""", """
d=sys.stdin.read().split()
n=int(d[0])
segs=[]
idx=1
for _ in range(n):
    l=int(d[idx]); r=int(d[idx+1]); idx+=2
    segs.append((l,r))
segs.sort()
cnt=0; cur_r=-1
for l,r in segs:
    if cnt==0 or l>cur_r:
        cnt+=1; cur_r=r
    elif r>cur_r:
        cur_r=r
print(cnt)
""")

add(78, '判断子序列', 2, """
题目描述：
给定两个只包含小写字母的字符串 s 和 t，判断 s 是否为 t 的子序列。子序列指从 t 中删除若干字符（也可以不删除）后，不改变剩余字符相对位置能得到 s。

输入格式：
第一行一个字符串 s（长度 1~10）。
第二行一个字符串 t（长度 1~20）。

输出格式：
如果 s 是 t 的子序列输出 Yes，否则输出 No。
""", """
n=random.randint(1,10); m=random.randint(5,20)
s=''.join(random.choice('abc') for _ in range(n))
t=''.join(random.choice('abc') for _ in range(m))
print(s)
print(t)
""", """
lines=sys.stdin.read().split()
s,t=lines[0],lines[1]
i=0
for ch in t:
    if i<len(s) and s[i]==ch:
        i+=1
print('Yes' if i==len(s) else 'No')
""")

add(79, '阶乘末尾零的个数', 2, """
题目描述：
给定非负整数 n，求 n!（n 的阶乘）的十进制表示末尾有多少个连续的零。

输入格式：
一个整数 n（0 ≤ n ≤ 1000000）。

输出格式：
输出一个整数，表示末尾零的个数。
""", """
print(random.randint(0,1000000))
""", """
n=int(sys.stdin.read())
c=0
while n:
    n//=5
    c+=n
print(c)
""")

add(80, '数组中的第k大元素', 2, """
题目描述：
给定 n 个互不相同的整数和整数 k，求数组中第 k 大的元素（按从大到小排序后的第 k 个，k 从 1 开始）。

输入格式：
第一行两个整数 n、k（1 ≤ k ≤ n ≤ 30）。
第二行 n 个互不相同的整数（1 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
输出一个整数，表示第 k 大的元素。
""", """
n=random.randint(5,30); k=random.randint(1,n)
a=random.sample(range(1,1001),n)
print(n,k)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0]); k=int(d[1]); a=list(map(int,d[2:2+n]))
print(sorted(a,reverse=True)[k-1])
""")

add(81, '快乐数', 2, """
题目描述：
对于一个正整数，每一次将该数替换为它各位数字的平方和，然后重复这个过程。如果最终能变成 1，则称这个数为快乐数；如果过程会无限循环且始终到不了 1，则不是快乐数。判断给定数是否为快乐数。

输入格式：
一个正整数 n（1 ≤ n ≤ 999）。

输出格式：
如果是快乐数输出 Yes，否则输出 No。
""", """
print(random.randint(1,999))
""", """
n=int(sys.stdin.read())
seen=set()
while n!=1 and n not in seen:
    seen.add(n)
    n=sum(int(c)*int(c) for c in str(n))
print('Yes' if n==1 else 'No')
""")

add(82, '只出现一次的数字', 2, """
题目描述：
给定一个长度为奇数的整数数组，其中只有一个数出现一次，其余每个数都恰好出现两次。找出只出现一次的那个数。

输入格式：
第一行一个奇数 n（3 ≤ n ≤ 31）。
第二行 n 个整数（1 ≤ 每个数 ≤ 50），用空格分隔。

输出格式：
输出只出现一次的那个数。
""", """
n=random.choice([5,7,9,11])
vals=random.sample(range(1,51),(n+1)//2)
a=[vals[0]]+vals[1:]+vals[1:]
random.shuffle(a)
print(n)
print(*a)
""", """
d=sys.stdin.read().split()
n=int(d[0]); a=list(map(int,d[1:1+n]))
x=0
for v in a:
    x^=v
print(x)
""")

add(83, '加一', 2, """
题目描述：
给定一个由若干位数字组成的非负整数（以数组形式给出，最高位不为 0），将这个整数加一后输出。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 8）。
第二行 n 个数字（0~9），用空格分隔，第一个数字不为 0。

输出格式：
输出加一后的结果（直接输出数字，不带空格）。
""", """
n=random.randint(1,8)
digits=[random.randint(1,9)]+[random.randint(0,9) for _ in range(n-1)]
print(n)
print(*digits)
""", """
d=sys.stdin.read().split()
n=int(d[0]); res=list(map(int,d[1:1+n]))
i=n-1
while i>=0 and res[i]==9:
    res[i]=0
    i-=1
if i>=0:
    res[i]+=1
else:
    res=[1]+res
print(''.join(map(str,res)))
""")

add(84, '字符串转整数', 2, """
题目描述：
实现一个简化的字符串转整数函数：读入一行字符串，按以下规则转换：忽略开头的空格；接着可选一个 '+' 或 '-' 号；然后读取尽可能多的连续数字字符；遇到非数字字符或字符串结束时停止；如果读不到任何数字，结果为 0。数字部分保证不超过 5 位，不会溢出。

输入格式：
一行一个字符串（长度 1~20，由空格、正负号、数字和小写字母组成），保证在忽略前导空格和符号后至少能读到一个数字或直接没有数字。

输出格式：
输出转换得到的整数。
""", """
sp=' '*random.randint(0,3)
sign=random.choice(['','+','-'])
num=str(random.randint(0,99999))
suffix=random.choice(['','abc',' xyz','!'])
print(sp+sign+num+suffix)
""", """
line=sys.stdin.read().splitlines()[0]
i=0
while i<len(line) and line[i]==' ':
    i+=1
sign=1
if i<len(line) and line[i] in '+-':
    if line[i]=='-':
        sign=-1
    i+=1
j=i
while j<len(line) and line[j].isdigit():
    j+=1
print(sign*int(line[i:j]) if j>i else 0)
""")

add(85, '分发饼干', 2, """
题目描述：
有 n 个孩子和 m 块饼干。第 i 个孩子的胃口值为 g[i]，第 j 块饼干的大小为 s[j]。每块饼干最多分给一个孩子，每个孩子最多得到一块饼干；只有当饼干大小不小于孩子胃口时，孩子才会满足。求最多能让多少个孩子满足。

输入格式：
第一行两个整数 n、m（1 ≤ n, m ≤ 20）。
第二行 n 个整数，表示每个孩子的胃口（1 ≤ 胃口 ≤ 20）。
第三行 m 个整数，表示每块饼干的大小（1 ≤ 大小 ≤ 20）。

输出格式：
输出一个整数，表示最多能满足的孩子数量。
""", """
n=random.randint(1,20); m=random.randint(1,20)
g=[random.randint(1,20) for _ in range(n)]
s=[random.randint(1,20) for _ in range(m)]
print(n,m); print(*g); print(*s)
""", """
d=sys.stdin.read().split()
n=int(d[0]); m=int(d[1])
g=sorted(map(int,d[2:2+n])); s=sorted(map(int,d[2+n:2+n+m]))
i=j=cnt=0
while i<n and j<m:
    if s[j]>=g[i]:
        cnt+=1; i+=1; j+=1
    else:
        j+=1
print(cnt)
""")

# ============================== 困难（15 题：86~100） ==============================

add(86, '最长递增子序列', 3, """
题目描述：
给定 n 个整数，求最长严格递增子序列的长度。子序列不要求连续，但必须保持原有相对顺序。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 60）。
第二行 n 个整数（1 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出一个整数，表示最长严格递增子序列的长度。
""", """
n=random.randint(10,60)
a=[random.randint(1,100) for _ in range(n)]
print(n)
print(*a)
""", """
import bisect
d=sys.stdin.read().split()
n=int(d[0]); a=list(map(int,d[1:1+n]))
tails=[]
for x in a:
    i=bisect.bisect_left(tails,x)
    if i==len(tails):
        tails.append(x)
    else:
        tails[i]=x
print(len(tails))
""")

add(87, '最长公共子序列', 3, """
题目描述：
给定两个只包含小写字母的字符串 s 和 t，求它们的最长公共子序列的长度（子序列不要求连续）。

输入格式：
第一行一个字符串 s（长度 1~40）。
第二行一个字符串 t（长度 1~40）。

输出格式：
输出一个整数，表示最长公共子序列的长度。
""", """
n=random.randint(5,25); m=random.randint(5,25)
print(''.join(random.choice('abcd') for _ in range(n)))
print(''.join(random.choice('abcd') for _ in range(m)))
""", """
lines=sys.stdin.read().split()
s,t=lines[0],lines[1]
dp=[[0]*(len(t)+1) for _ in range(len(s)+1)]
for i in range(1,len(s)+1):
    for j in range(1,len(t)+1):
        if s[i-1]==t[j-1]:
            dp[i][j]=dp[i-1][j-1]+1
        elif dp[i-1][j]>=dp[i][j-1]:
            dp[i][j]=dp[i-1][j]
        else:
            dp[i][j]=dp[i][j-1]
print(dp[len(s)][len(t)])
""")

add(88, '编辑距离', 3, """
题目描述：
给定两个只包含小写字母的字符串 s 和 t，求将 s 转换成 t 所使用的最少操作数。每次可以执行以下三种操作之一：插入一个字符、删除一个字符、替换一个字符。

输入格式：
第一行一个字符串 s（长度 1~40）。
第二行一个字符串 t（长度 1~40）。

输出格式：
输出一个整数，表示最少操作数。
""", """
n=random.randint(3,20); m=random.randint(3,20)
print(''.join(random.choice('abcd') for _ in range(n)))
print(''.join(random.choice('abcd') for _ in range(m)))
""", """
lines=sys.stdin.read().split()
s,t=lines[0],lines[1]
n=len(s); m=len(t)
dp=list(range(m+1))
for i in range(1,n+1):
    prev=dp[0]
    dp[0]=i
    for j in range(1,m+1):
        tmp=dp[j]
        if s[i-1]==t[j-1]:
            dp[j]=prev
        else:
            dp[j]=1+min(prev,dp[j],dp[j-1])
        prev=tmp
print(dp[m])
""")

add(89, '0-1背包', 3, """
题目描述：
有 n 件物品和一个容量为 W 的背包。第 i 件物品的重量为 w[i]，价值为 v[i]，每件物品最多只能选一次。求在不超过背包容量的前提下能获得的最大总价值。

输入格式：
第一行两个整数 n、W（1 ≤ n ≤ 12，1 ≤ W ≤ 50）。
接下来 n 行，每行两个整数 w[i]、v[i]（1 ≤ w[i] ≤ 15，1 ≤ v[i] ≤ 30）。

输出格式：
输出一个整数，表示最大总价值。
""", """
n=random.randint(3,12); W=random.randint(5,50)
print(n,W)
for _ in range(n):
    print(random.randint(1,15),random.randint(1,30))
""", """
d=sys.stdin.read().split()
n=int(d[0]); W=int(d[1])
dp=[0]*(W+1)
idx=2
for _ in range(n):
    w=int(d[idx]); v=int(d[idx+1]); idx+=2
    for c in range(W,w-1,-1):
        if dp[c-w]+v>dp[c]:
            dp[c]=dp[c-w]+v
print(dp[W])
""")

add(90, '最长回文子串长度', 3, """
题目描述：
给定一个只包含小写字母的字符串，求它的最长回文子串的长度（子串要求连续）。

输入格式：
一行一个字符串，长度 1~50。

输出格式：
输出一个整数，表示最长回文子串的长度。
""", """
n=random.randint(1,50)
print(''.join(random.choice('abcd') for _ in range(n)))
""", """
s=sys.stdin.read().strip()
n=len(s); best=0
for c in range(n):
    l=r=c
    while l>=0 and r<n and s[l]==s[r]:
        best=max(best,r-l+1); l-=1; r+=1
    l=c; r=c+1
    while l>=0 and r<n and s[l]==s[r]:
        best=max(best,r-l+1); l-=1; r+=1
print(best)
""")

add(91, '无重复字符的最长子串', 3, """
题目描述：
给定一个只包含小写字母的字符串，找出其中不含重复字符的最长子串的长度（子串要求连续）。

输入格式：
一行一个字符串，长度 1~80。

输出格式：
输出一个整数，表示最长无重复字符子串的长度。
""", """
n=random.randint(1,80)
print(''.join(random.choice('abcdefgh') for _ in range(n)))
""", """
s=sys.stdin.read().strip()
last={}; start=0; best=0
for i,ch in enumerate(s):
    if ch in last and last[ch]>=start:
        start=last[ch]+1
    last[ch]=i
    if i-start+1>best:
        best=i-start+1
print(best)
""")

add(92, '岛屿数量', 3, """
题目描述：
给定一个由字符 0 和 1 组成的 m 行 n 列网格，1 表示陆地，0 表示水域。岛屿由四方向（上下左右）相邻的陆地连接而成，求网格中岛屿的数量。

输入格式：
第一行两个整数 m、n（1 ≤ m, n ≤ 8）。
接下来 m 行，每行一个长度为 n 的 01 字符串，表示网格的一行。

输出格式：
输出一个整数，表示岛屿数量。
""", """
m=random.randint(3,8); n=random.randint(3,8)
print(m,n)
for _ in range(m):
    print(''.join('1' if random.random()<0.4 else '0' for _ in range(n)))
""", """
lines=sys.stdin.read().split()
m=int(lines[0]); n=int(lines[1])
g=[list(lines[2+i]) for i in range(m)]
cnt=0
for i in range(m):
    for j in range(n):
        if g[i][j]=='1':
            cnt+=1; g[i][j]='0'; st=[(i,j)]
            while st:
                x,y=st.pop()
                for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
                    nx,ny=x+dx,y+dy
                    if 0<=nx<m and 0<=ny<n and g[nx][ny]=='1':
                        g[nx][ny]='0'; st.append((nx,ny))
print(cnt)
""")

add(93, '课程表', 3, """
题目描述：
某个专业共有 numCourses 门课程，编号为 1 到 numCourses。先修关系用若干对 (a, b) 表示：要学习课程 a，必须先完成课程 b。判断是否可以完成所有课程（即先修关系中不存在环）。

输入格式：
第一行两个整数 numCourses、m（1 ≤ numCourses ≤ 10，0 ≤ m ≤ 12）。
接下来 m 行，每行两个整数 a、b，表示学习 a 之前必须先学 b。

输出格式：
如果可以完成所有课程输出 Yes，否则输出 No。
""", """
n=random.randint(4,10); m=random.randint(3,12)
edges=[]
for _ in range(m):
    if random.random()<0.75:
        a=random.randint(2,n); b=random.randint(1,a-1)
    else:
        a=random.randint(1,n); b=random.randint(1,n)
        if a==b:
            continue
    edges.append((a,b))
print(n,len(edges))
for a,b in edges:
    print(a,b)
""", """
d=sys.stdin.read().split()
n=int(d[0]); m=int(d[1])
adj=[[] for _ in range(n+1)]; indeg=[0]*(n+1)
idx=2
for _ in range(m):
    a=int(d[idx]); b=int(d[idx+1]); idx+=2
    adj[b].append(a); indeg[a]+=1
q=[i for i in range(1,n+1) if indeg[i]==0]
seen=0
while q:
    u=q.pop(); seen+=1
    for v in adj[u]:
        indeg[v]-=1
        if indeg[v]==0:
            q.append(v)
print('Yes' if seen==n else 'No')
""")

add(94, '单源最短路径', 3, """
题目描述：
给定一个 n 个节点、m 条边的无向带权连通图（节点编号 1 到 n），边权均为正整数。求从起点 s 到每个节点的最短路径长度。

输入格式：
第一行三个整数 n、m、s（2 ≤ n ≤ 10，1 ≤ m ≤ 20）。
接下来 m 行，每行三个整数 u、v、w，表示节点 u 与 v 之间有一条长度为 w 的边（1 ≤ w ≤ 20）。

输出格式：
一行输出 n 个整数，依次表示从 s 到节点 1、2、...、n 的最短距离，用空格分隔。
""", """
n=random.randint(4,10)
edges={}
for v in range(2,n+1):
    u=random.randint(1,v-1)
    edges[(u,v)]=random.randint(1,20)
for _ in range(random.randint(0,n)):
    a,b=sorted(random.sample(range(1,n+1),2))
    if (a,b) not in edges:
        edges[(a,b)]=random.randint(1,20)
s=random.randint(1,n)
items=list(edges.items())
random.shuffle(items)
print(n,len(items),s)
for (a,b),w in items:
    print(a,b,w)
""", """
import heapq
d=sys.stdin.read().split()
n=int(d[0]); m=int(d[1]); s=int(d[2])
adj=[[] for _ in range(n+1)]
idx=3
for _ in range(m):
    u=int(d[idx]); v=int(d[idx+1]); w=int(d[idx+2]); idx+=3
    adj[u].append((v,w)); adj[v].append((u,w))
INF=10**18
dist=[INF]*(n+1); dist[s]=0; pq=[(0,s)]
while pq:
    du,u=heapq.heappop(pq)
    if du>dist[u]:
        continue
    for v,w in adj[u]:
        if du+w<dist[v]:
            dist[v]=du+w
            heapq.heappush(pq,(dist[v],v))
print(*dist[1:])
""")

add(95, '连通块数量', 3, """
题目描述：
给定一个 n 个节点、m 条边的无向图（节点编号 1 到 n，可能有重边），求图中有多少个连通块。

输入格式：
第一行两个整数 n、m（1 ≤ n ≤ 15，1 ≤ m ≤ 12）。
接下来 m 行，每行两个整数 u、v（1 ≤ u, v ≤ n，u ≠ v），表示 u 与 v 之间有一条边。

输出格式：
输出一个整数，表示连通块的数量。
""", """
n=random.randint(5,15); m=random.randint(3,12)
print(n,m)
for _ in range(m):
    u,v=random.sample(range(1,n+1),2)
    print(u,v)
""", """
d=sys.stdin.read().split()
n=int(d[0]); m=int(d[1]); p=list(range(n+1))
def find(x):
    while p[x]!=x:
        p[x]=p[p[x]]; x=p[x]
    return x
comp=n; idx=2
for _ in range(m):
    a=int(d[idx]); b=int(d[idx+1]); idx+=2
    ra,rb=find(a),find(b)
    if ra!=rb:
        p[ra]=rb; comp-=1
print(comp)
""")

add(96, '区间内素数个数', 3, """
题目描述：
给定两个正整数 L 和 R（L ≤ R），统计闭区间 [L, R] 内素数的个数。

输入格式：
一行两个整数 L、R（2 ≤ L ≤ R ≤ 200000）。

输出格式：
输出一个整数，表示区间内素数的个数。
""", """
l=random.randint(2,150000)
r=l+random.randint(100,50000)
print(l,r)
""", """
L,R=map(int,sys.stdin.read().split())
sieve=bytearray([1])*(R+1)
sieve[0]=0; sieve[1]=0
i=2
while i*i<=R:
    if sieve[i]:
        for j in range(i*i,R+1,i):
            sieve[j]=0
    i+=1
print(sum(sieve[L:R+1]))
""")

add(97, '网格路径数', 3, """
题目描述：
给定一个 m 行 n 列的网格，每个格子是空地 '.' 或障碍 '#'。从左上角 (1,1) 出发，每次只能向右或向下移动一格，求到达右下角 (m,n) 的不同路径数量（对 1,000,000,007 取模）。保证起点和终点都是空地。

输入格式：
第一行两个整数 m、n（2 ≤ m, n ≤ 8）。
接下来 m 行，每行一个长度为 n 的只包含 '.' 和 '#' 的字符串。

输出格式：
输出一个整数，表示路径数对 1000000007 取模的结果。
""", """
m=random.randint(2,8); n=random.randint(2,8)
g=[['.' if random.random()>0.25 else '#' for _ in range(n)] for _ in range(m)]
g[0][0]='.'; g[m-1][n-1]='.'
print(m,n)
for row in g:
    print(''.join(row))
""", """
lines=sys.stdin.read().split()
m=int(lines[0]); n=int(lines[1])
g=[lines[2+i] for i in range(m)]
MOD=1000000007
dp=[0]*n; dp[0]=1
for i in range(m):
    for j in range(n):
        if g[i][j]=='#':
            dp[j]=0
        elif j>0:
            dp[j]=(dp[j]+dp[j-1])%MOD
print(dp[n-1]%MOD)
""")

add(98, 'N皇后方案数', 3, """
题目描述：
将 n 个皇后放在 n×n 的棋盘上，使得任意两个皇后都不能互相攻击（不能在同一行、同一列或同一斜线上）。求共有多少种不同的摆放方案。

输入格式：
一个整数 n（1 ≤ n ≤ 9）。

输出格式：
输出一个整数，表示方案数。
""", """
print(random.randint(1,9))
""", """
n=int(sys.stdin.read())
res=[0]
cols=set(); d1=set(); d2=set()
def dfs(r):
    if r==n:
        res[0]+=1
        return
    for c in range(n):
        if c in cols or r-c in d1 or r+c in d2:
            continue
        cols.add(c); d1.add(r-c); d2.add(r+c)
        dfs(r+1)
        cols.remove(c); d1.remove(r-c); d2.remove(r+c)
dfs(0)
print(res[0])
""")

add(99, '接雨水', 3, """
题目描述：
给定 n 个非负整数表示宽度均为 1 的柱子的高度，计算按此排列的柱子在下雨之后能接住多少单位的雨水。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 60）。
第二行 n 个整数，表示每根柱子的高度（0 ≤ 高度 ≤ 50），用空格分隔。

输出格式：
输出一个整数，表示能接住的雨水总量。
""", """
n=random.randint(5,60)
print(n)
print(*[random.randint(0,50) for _ in range(n)])
""", """
d=sys.stdin.read().split()
n=int(d[0]); h=list(map(int,d[1:1+n]))
l=0; r=n-1; lm=0; rm=0; ans=0
while l<r:
    if h[l]<h[r]:
        if h[l]>=lm:
            lm=h[l]
        else:
            ans+=lm-h[l]
        l+=1
    else:
        if h[r]>=rm:
            rm=h[r]
        else:
            ans+=rm-h[r]
        r-=1
print(ans)
""")

add(100, '股票买卖的最佳时机（最多k次交易）', 3, """
题目描述：
给定 n 天的股票价格 p[i] 和一个整数 k，你最多可以完成 k 笔交易（每次先买入后卖出，且同一时间最多持有一支股票，卖出后才能再次买入）。求能获得的最大利润。

输入格式：
第一行两个整数 n、k（2 ≤ n ≤ 30，1 ≤ k ≤ 3）。
第二行 n 个正整数，表示每天的价格（1 ≤ 价格 ≤ 50），用空格分隔。

输出格式：
输出一个整数，表示最大利润。
""", """
n=random.randint(6,30); k=random.randint(1,3)
print(n,k)
print(*[random.randint(1,50) for _ in range(n)])
""", """
d=sys.stdin.read().split()
n=int(d[0]); k=int(d[1]); p=list(map(int,d[2:2+n]))
NEG=-10**18
hold=[NEG]*(k+1)
cash=[0]*(k+1)
for x in p:
    for t in range(k,0,-1):
        if cash[t-1]-x>hold[t]:
            hold[t]=cash[t-1]-x
        if hold[t]+x>cash[t]:
            cash[t]=hold[t]+x
print(max(cash))
""")


# ============================== 校验与生成 ==============================

def run_gen(gen_src, seed=None):
    if seed is not None:
        random.seed(seed)
    g = {'random': random, '__name__': '__gen__'}
    import io
    from contextlib import redirect_stdout
    buf = io.StringIO()
    with redirect_stdout(buf):
        exec(compile(gen_src, '<gen>', 'exec'), g)
    return buf.getvalue()


def run_sol(sol_src, inp):
    import io
    g = {'sys': sys, 'math': __import__('math'), '__name__': '__sol__'}
    buf = io.StringIO()
    old_in, old_out = sys.stdin, sys.stdout
    sys.stdin = io.StringIO(inp)
    sys.stdout = buf
    try:
        exec(compile(sol_src, '<sol>', 'exec'), g)
    finally:
        sys.stdin, sys.stdout = old_in, old_out
    return buf.getvalue()


def validate(problems):
    errs = []
    for p in problems:
        if not p['gen'] or not p['sol']:
            errs.append((p['no'], 'empty gen/sol'))
            continue
        for r in range(4):
            try:
                inp = run_gen(p['gen'], seed=1000 + p['no'] * 10 + r)
                if not inp.strip():
                    errs.append((p['no'], 'empty generated input'))
                    break
                out = run_sol(p['sol'], inp)
                out2 = run_sol(p['sol'], inp)
                if out != out2:
                    errs.append((p['no'], 'nondeterministic solution'))
                    break
                if out.strip() == '' and '空行' not in p['text']:
                    errs.append((p['no'], 'empty solution output'))
                    break
            except Exception as e:
                errs.append((p['no'], 'runtime error: %r' % (e,)))
                break
    return errs


def build_text(p):
    random.seed(20261218)
    g = {'random': random, '__name__': '__gen__'}
    import io
    from contextlib import redirect_stdout
    buf = io.StringIO()
    with redirect_stdout(buf):
        exec(compile(p['gen'], '<gen>', 'exec'), g)
    sample_in = buf.getvalue()
    sample_out = run_sol(p['sol'], sample_in)
    return (p['text'].strip()
            + '\n\n示例输入：\n' + sample_in.rstrip('\n')
            + '\n\n示例输出：\n' + sample_out.rstrip('\n'))


def sql_escape(s):
    return s.replace('\\', '\\\\').replace("'", "''")


def main():
    sql_only = '--sql-only' in sys.argv
    nos = [p['no'] for p in PROBLEMS]
    assert nos == list(range(1, 101)), '题号必须为 1..100，实际: %s' % nos
    assert len(set(p['title'] for p in PROBLEMS)) == 100, '题目标题重复'
    for p in PROBLEMS:
        assert 1 <= p['diff'] <= 3
        assert 10 <= p['count'] <= 1000

    if not sql_only:
        errs = validate(PROBLEMS)
        if errs:
            for no, msg in errs:
                print('[FAIL] #%d %s' % (no, msg))
            sys.exit(1)
        print('[OK] 100 道题的生成器与参考解已校验通过')

    base = os.path.dirname(os.path.abspath(__file__))
    sql_path = os.path.join(base, '14_algorithm_bank.sql')
    lines = [
        '-- 在线算法刷题平台题库（100 道题：55 简单 / 30 中等 / 15 困难）',
        '-- question_answer 为 JSON：{"gen": 随机测试生成器(Python), "sol": 参考解法(Python)}',
        '-- 可按 question_no 重复执行导入（ON DUPLICATE KEY UPDATE）',
        'USE youtube;',
        '',
    ]
    for p in PROBLEMS:
        text = build_text(p)
        answer = json.dumps({'gen': p['gen'], 'sol': p['sol']}, ensure_ascii=False)
        tl = 1000 if p['diff'] < 3 else 2000
        lines.append(
            "INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES ("
            "%d, '%s', '%s', '%s', %d, %d, %d, %d, 'C,C++,Java,C#,Python') "
            "ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);"
            % (p['no'], sql_escape(p['title']), sql_escape(text), sql_escape(answer),
               p['diff'], p['count'], tl, 256))
    with open(sql_path, 'w', encoding='utf-8') as f:
        f.write('\n'.join(lines) + '\n')
    print('[OK] 已生成 %s (%d 行)' % (sql_path, len(lines)))


if __name__ == '__main__':
    main()
