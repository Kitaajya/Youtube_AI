-- 在线算法刷题平台题库（100 道题：55 简单 / 30 中等 / 15 困难）
-- question_answer 为 JSON：{"gen": 随机测试生成器(Python), "sol": 参考解法(Python)}
-- 可按 question_no 重复执行导入（ON DUPLICATE KEY UPDATE）
USE youtube;

INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (1, 'A+B问题', '题目描述：
输入两个整数 a 和 b，输出它们的和。

输入格式：
一行两个整数 a、b（-1000 ≤ a, b ≤ 1000）。

输出格式：
输出一个整数，表示 a + b 的值。

示例输入：
-211 -971

示例输出：
-1182', '{"gen": "a=random.randint(-1000,1000)\\nb=random.randint(-1000,1000)\\nprint(a,b)", "sol": "a,b=map(int,sys.stdin.read().split())\\nprint(a+b)"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (2, '两数最大值', '题目描述：
输入两个整数，输出其中较大的一个。

输入格式：
一行两个整数 a、b（-1000 ≤ a, b ≤ 1000）。

输出格式：
输出一个整数，表示两数中的最大值。

示例输入：
-211 -971

示例输出：
-211', '{"gen": "print(random.randint(-1000,1000),random.randint(-1000,1000))", "sol": "a,b=map(int,sys.stdin.read().split())\\nprint(max(a,b))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (3, '三个数的最小值', '题目描述：
输入三个整数，输出其中最小的一个。

输入格式：
一行三个整数 a、b、c（-1000 ≤ a, b, c ≤ 1000）。

输出格式：
输出一个整数，表示最小值。

示例输入：
-211 -971 739

示例输出：
-971', '{"gen": "print(random.randint(-1000,1000),random.randint(-1000,1000),random.randint(-1000,1000))", "sol": "a=map(int,sys.stdin.read().split())\\nprint(min(a))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (4, '1到n的和', '题目描述：
给定正整数 n，计算 1 + 2 + ... + n 的值。

输入格式：
一个正整数 n（1 ≤ n ≤ 100000）。

输出格式：
输出一个整数，表示求和结果。

示例输入：
50502

示例输出：
1275251253', '{"gen": "print(random.randint(1,100000))", "sol": "n=int(sys.stdin.read())\\nprint(n*(n+1)//2)"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (5, 'n的阶乘', '题目描述：
给定非负整数 n，计算 n! = 1 × 2 × ... × n（规定 0! = 1）。

输入格式：
一个整数 n（0 ≤ n ≤ 12）。

输出格式：
输出一个整数，表示 n! 的值。

示例输入：
6

示例输出：
720', '{"gen": "print(random.randint(0,12))", "sol": "n=int(sys.stdin.read())\\nprint(math.factorial(n))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (6, '判断偶数', '题目描述：
给定整数 n，判断它是否为偶数。

输入格式：
一个整数 n（-1000 ≤ n ≤ 1000）。

输出格式：
如果是偶数输出 Yes，否则输出 No。

示例输入：
-211

示例输出：
No', '{"gen": "print(random.randint(-1000,1000))", "sol": "n=int(sys.stdin.read())\\nprint(''Yes'' if n%2==0 else ''No'')"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (7, '判断素数', '题目描述：
给定正整数 n，判断它是否为素数（只能被 1 和自身整除且大于 1）。

输入格式：
一个整数 n（2 ≤ n ≤ 50000）。

输出格式：
如果是素数输出 Yes，否则输出 No。

示例输入：
25252

示例输出：
No', '{"gen": "print(random.randint(2,50000))", "sol": "n=int(sys.stdin.read())\\nok=n>=2\\ni=2\\nwhile i*i<=n:\\n    if n%i==0:\\n        ok=False\\n        break\\n    i+=1\\nprint(''Yes'' if ok else ''No'')"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (8, '最大公约数', '题目描述：
输入两个正整数 a 和 b，求它们的最大公约数。

输入格式：
一行两个正整数 a、b（1 ≤ a, b ≤ 100000）。

输出格式：
输出一个整数，表示 a 和 b 的最大公约数。

示例输入：
50502 1889

示例输出：
1', '{"gen": "print(random.randint(1,100000),random.randint(1,100000))", "sol": "a,b=map(int,sys.stdin.read().split())\\nprint(math.gcd(a,b))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (9, '最小公倍数', '题目描述：
输入两个正整数 a 和 b，求它们的最小公倍数。

输入格式：
一行两个正整数 a、b（1 ≤ a, b ≤ 1000）。

输出格式：
输出一个整数，表示 a 和 b 的最小公倍数。

示例输入：
395 15

示例输出：
1185', '{"gen": "print(random.randint(1,1000),random.randint(1,1000))", "sol": "a,b=map(int,sys.stdin.read().split())\\nprint(a*b//math.gcd(a,b))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (10, '数组最大值', '题目描述：
给定 n 个整数，输出其中的最大值。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-1000 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
输出一个整数，表示数组中的最大值。

示例输入：
50
-971 739 180 -452 -429 -931 611 -411 868 -86 348 -43 408 -692 -478 851 -205 -8 821 -154 563 -591 672 94 -966 -740 -416 -389 -641 989 980 794 -386 -172 -464 -51 569 658 203 -350 -573 -715 82 225 -704 902 -920 -183 230 161

示例输出：
989', '{"gen": "n=random.randint(1,100)\\na=[random.randint(-1000,1000) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nprint(max(a))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (11, '数组最小值', '题目描述：
给定 n 个整数，输出其中的最小值。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-1000 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
输出一个整数，表示数组中的最小值。

示例输入：
50
-971 739 180 -452 -429 -931 611 -411 868 -86 348 -43 408 -692 -478 851 -205 -8 821 -154 563 -591 672 94 -966 -740 -416 -389 -641 989 980 794 -386 -172 -464 -51 569 658 203 -350 -573 -715 82 225 -704 902 -920 -183 230 161

示例输出：
-971', '{"gen": "n=random.randint(1,100)\\na=[random.randint(-1000,1000) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nprint(min(a))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (12, '数组求和', '题目描述：
给定 n 个整数，输出它们的总和。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-1000 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
输出一个整数，表示数组元素之和。

示例输入：
50
-971 739 180 -452 -429 -931 611 -411 868 -86 348 -43 408 -692 -478 851 -205 -8 821 -154 563 -591 672 94 -966 -740 -416 -389 -641 989 980 794 -386 -172 -464 -51 569 658 203 -350 -573 -715 82 225 -704 902 -920 -183 230 161

示例输出：
-1173', '{"gen": "n=random.randint(1,100)\\na=[random.randint(-1000,1000) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nprint(sum(a))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (13, '数组平均值', '题目描述：
给定 n 个非负整数，求它们的平均值。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个整数（0 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出平均值，保留两位小数。

示例输入：
25
1 73 34 35 4 100 36 57 84 59 88 19 32 49 62 52 97 25 68 2 16 36 38 22 38

示例输出：
45.08', '{"gen": "n=random.randint(1,50)\\na=[random.randint(0,100) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nprint(''%.2f'' % (sum(a)/n))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (14, '数组反转输出', '题目描述：
给定 n 个整数，将它们按相反的顺序输出。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个整数（-1000 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
一行输出反转后的 n 个整数，用空格分隔。

示例输入：
25
-971 739 180 -452 -429 -931 611 -411 868 -86 348 -43 408 -692 -478 851 -205 -8 821 -154 563 -591 672 94 -966

示例输出：
-966 94 672 -591 563 -154 821 -8 -205 851 -478 -692 408 -43 348 -86 868 -411 611 -931 -429 -452 180 739 -971', '{"gen": "n=random.randint(1,50)\\na=[random.randint(-1000,1000) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nprint(*a[::-1])"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (15, '统计正数个数', '题目描述：
给定 n 个整数，统计其中正数（大于 0）的个数。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出一个整数，表示正数的个数。

示例输入：
50
-97 47 -32 -29 -92 -27 14 68 19 76 -62 -35 -1 24 5 95 -49 36 -96 -68 -27 -24 -56 -24 3 -33 18 96 50 -19 -47 -65 35 53 -63 -90 2 53 45 3 87 84 -6 84 -20 52 -49 -4 -86 -10

示例输出：
23', '{"gen": "n=random.randint(1,100)\\na=[random.randint(-100,100) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nprint(sum(1 for x in a if x>0))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (16, '统计偶数个数', '题目描述：
给定 n 个整数，统计其中偶数的个数（0 也是偶数）。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出一个整数，表示偶数的个数。

示例输入：
50
-97 47 -32 -29 -92 -27 14 68 19 76 -62 -35 -1 24 5 95 -49 36 -96 -68 -27 -24 -56 -24 3 -33 18 96 50 -19 -47 -65 35 53 -63 -90 2 53 45 3 87 84 -6 84 -20 52 -49 -4 -86 -10

示例输出：
26', '{"gen": "n=random.randint(1,100)\\na=[random.randint(-100,100) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nprint(sum(1 for x in a if x%2==0))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (17, '数组极差', '题目描述：
给定 n 个整数，极差 = 最大值 - 最小值，求该数组的极差。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-1000 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
输出一个整数，表示极差。

示例输入：
50
-971 739 180 -452 -429 -931 611 -411 868 -86 348 -43 408 -692 -478 851 -205 -8 821 -154 563 -591 672 94 -966 -740 -416 -389 -641 989 980 794 -386 -172 -464 -51 569 658 203 -350 -573 -715 82 225 -704 902 -920 -183 230 161

示例输出：
1960', '{"gen": "n=random.randint(1,100)\\na=[random.randint(-1000,1000) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nprint(max(a)-min(a))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (18, '字符串长度', '题目描述：
给定一个只包含小写字母的字符串，输出它的长度。

输入格式：
一行一个字符串，长度 1~50。

输出格式：
输出一个整数，表示字符串长度。

示例输入：
asiibzjovoweimpnygraejjfj

示例输出：
25', '{"gen": "n=random.randint(1,50)\\nprint(''''.join(random.choice(''abcdefghijklmnopqrstuvwxyz'') for _ in range(n)))", "sol": "s=sys.stdin.read().strip()\\nprint(len(s))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (19, '字符串反转', '题目描述：
给定一个只包含小写字母的字符串，输出反转后的字符串。

输入格式：
一行一个字符串，长度 1~50。

输出格式：
输出反转后的字符串。

示例输入：
asiibzjovoweimpnygraejjfj

示例输出：
jfjjeargynpmiewovojzbiisa', '{"gen": "n=random.randint(1,50)\\nprint(''''.join(random.choice(''abcdefghijklmnopqrstuvwxyz'') for _ in range(n)))", "sol": "s=sys.stdin.read().strip()\\nprint(s[::-1])"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (20, '回文串判断', '题目描述：
如果一个字符串正着读和反着读完全相同，则称它为回文串。判断给定字符串是否为回文串。

输入格式：
一行一个只包含小写字母的字符串，长度 1~50。

输出格式：
如果是回文串输出 Yes，否则输出 No。

示例输入：
iibzjovowebewovojzbii

示例输出：
Yes', '{"gen": "if random.random()<0.5:\\n    half=''''.join(random.choice(''abcdefghijklmnopqrstuvwxyz'') for _ in range(random.randint(1,10)))\\n    mid=random.choice(['''',''a'',''b'',''c''])\\n    print(half+mid+half[::-1])\\nelse:\\n    n=random.randint(2,20)\\n    print(''''.join(random.choice(''abcdefghijklmnopqrstuvwxyz'') for _ in range(n)))", "sol": "s=sys.stdin.read().strip()\\nprint(''Yes'' if s==s[::-1] else ''No'')"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (21, '回文数判断', '题目描述：
如果一个整数正着读和反着读完全相同，则称它为回文数。判断给定非负整数是否为回文数。

输入格式：
一个整数 n（0 ≤ n ≤ 1000000000）。

输出格式：
如果是回文数输出 Yes，否则输出 No。

示例输入：
413705378

示例输出：
No', '{"gen": "print(random.randint(0,1000000000))", "sol": "s=sys.stdin.read().strip()\\nprint(''Yes'' if s==s[::-1] else ''No'')"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (22, '数字各位之和', '题目描述：
给定一个非负整数 n，求它十进制表示中各位数字之和。

输入格式：
一个整数 n（0 ≤ n ≤ 1000000000）。

输出格式：
输出一个整数，表示各位数字之和。

示例输入：
413705378

示例输出：
38', '{"gen": "print(random.randint(0,1000000000))", "sol": "s=sys.stdin.read().strip()\\nprint(sum(int(c) for c in s))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (23, '数字反转', '题目描述：
给定一个正整数 n，将它各位数字反转后输出（反转后的前导零需要去掉）。

输入格式：
一个正整数 n（1 ≤ n ≤ 1000000000）。

输出格式：
输出反转后的整数。

示例输入：
413705379

示例输出：
973507314', '{"gen": "print(random.randint(1,1000000000))", "sol": "s=sys.stdin.read().strip()\\nprint(int(s[::-1]))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (24, '斐波那契数列第n项', '题目描述：
斐波那契数列定义为：F(1) = 1，F(2) = 1，F(n) = F(n-1) + F(n-2)（n ≥ 3）。求第 n 项。

输入格式：
一个整数 n（1 ≤ n ≤ 50）。

输出格式：
输出一个整数，表示 F(n)。

示例输入：
25

示例输出：
75025', '{"gen": "print(random.randint(1,50))", "sol": "n=int(sys.stdin.read())\\na,b=1,1\\nfor _ in range(n-1):\\n    a,b=b,a+b\\nprint(a)"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (25, '判断闰年', '题目描述：
闰年的判定规则：能被 4 整除且不能被 100 整除，或者能被 400 整除的年份为闰年。判断给定年份是否为闰年。

输入格式：
一个整数 year（1 ≤ year ≤ 9999）。

输出格式：
如果是闰年输出 Yes，否则输出 No。

示例输入：
6313

示例输出：
No', '{"gen": "print(random.randint(1,9999))", "sol": "y=int(sys.stdin.read())\\nok=(y%4==0 and y%100!=0) or y%400==0\\nprint(''Yes'' if ok else ''No'')"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (26, '平方和', '题目描述：
计算 1² + 2² + ... + n² 的值。

输入格式：
一个整数 n（1 ≤ n ≤ 1000）。

输出格式：
输出一个整数，表示平方和。

示例输入：
395

示例输出：
20621370', '{"gen": "print(random.randint(1,1000))", "sol": "n=int(sys.stdin.read())\\nprint(n*(n+1)*(2*n+1)//6)"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (27, '数组第二大值', '题目描述：
给定 n 个互不相同的整数，求其中第二大的数。

输入格式：
第一行一个整数 n（2 ≤ n ≤ 50）。
第二行 n 个互不相同的整数（-1000 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
输出一个整数，表示第二大的数。

示例输入：
26
-971 739 180 -452 -429 -931 611 -411 868 -86 348 -43 408 -692 -478 851 -205 -8 821 -154 563 -591 672 94 -966 -740

示例输出：
851', '{"gen": "n=random.randint(2,50)\\na=random.sample(range(-1000,1001),n)\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\na.sort()\\nprint(a[-2])"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (28, '数组去重计数', '题目描述：
给定 n 个整数，统计其中不同整数的个数（重复出现的只算一次）。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个整数（1 ≤ 每个数 ≤ 20），用空格分隔。

输出格式：
输出一个整数，表示不同整数的个数。

示例输入：
25
1 19 9 9 2 10 15 15 5 9 13 16 14 7 18 1 5 10 10 6 10 13 9 15 19

示例输出：
13', '{"gen": "n=random.randint(1,50)\\na=[random.randint(1,20) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nprint(len(set(a)))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (29, '数组升序排序', '题目描述：
给定 n 个整数，将它们按从小到大的顺序输出。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个整数（-1000 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
一行输出排序后的 n 个整数，用空格分隔。

示例输入：
25
-971 739 180 -452 -429 -931 611 -411 868 -86 348 -43 408 -692 -478 851 -205 -8 821 -154 563 -591 672 94 -966

示例输出：
-971 -966 -931 -692 -591 -478 -452 -429 -411 -205 -154 -86 -43 -8 94 180 348 408 563 611 672 739 821 851 868', '{"gen": "n=random.randint(1,50)\\na=[random.randint(-1000,1000) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\na.sort()\\nprint(*a)"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (30, '查找元素位置', '题目描述：
给定 n 个整数和待查找的整数 x，输出 x 第一次出现的位置（从 1 开始编号）；如果不存在，输出 -1。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 30）。
第二行 n 个整数（1 ≤ 每个数 ≤ 50），用空格分隔。
第三行一个整数 x（1 ≤ x ≤ 50）。

输出格式：
输出一个整数，表示 x 第一次出现的位置，不存在输出 -1。

示例输入：
13
1 37 18 18 3 19 29 43 30 45 10 17 25
32

示例输出：
-1', '{"gen": "n=random.randint(1,30)\\na=[random.randint(1,50) for _ in range(n)]\\nprint(n)\\nprint(*a)\\nprint(random.randint(1,50))", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nx=int(d[1+n])\\nprint(a.index(x)+1 if x in a else -1)"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (31, '统计元素出现次数', '题目描述：
给定 n 个整数和整数 x，统计 x 在数组中出现的次数。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个整数（1 ≤ 每个数 ≤ 30），用空格分隔。
第三行一个整数 x（1 ≤ x ≤ 30）。

输出格式：
输出一个整数，表示 x 出现的次数。

示例输入：
25
1 28 19 9 9 2 26 10 30 15 22 15 23 5 9 29 13 16 29 14 25 7 27 18 1
5

示例输出：
1', '{"gen": "n=random.randint(1,50)\\na=[random.randint(1,30) for _ in range(n)]\\nprint(n)\\nprint(*a)\\nprint(random.randint(1,30))", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nx=int(d[1+n])\\nprint(a.count(x))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (32, '鸡兔同笼', '题目描述：
笼子里有若干只鸡和兔，已知总头数为 h，总脚数为 f。鸡有 2 只脚，兔有 4 只脚，求鸡和兔各有多少只。数据保证有非负整数解。

输入格式：
一行两个整数 h 和 f（0 ≤ h ≤ 100，0 ≤ f ≤ 400）。

输出格式：
一行输出两个整数，依次为鸡的只数和兔的只数，用空格分隔。

示例输入：
24 48

示例输出：
24 0', '{"gen": "c=random.randint(0,50)\\nr=random.randint(0,50)\\nprint(c+r,2*c+4*r)", "sol": "h,f=map(int,sys.stdin.read().split())\\nr=(f-2*h)//2\\nprint(h-r,r)"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (33, '三角形判断', '题目描述：
给定三条边的长度 a、b、c，判断它们能否构成一个非退化的三角形（任意两边之和大于第三边）。

输入格式：
一行三个正整数 a、b、c（1 ≤ a, b, c ≤ 100）。

输出格式：
能构成三角形输出 Yes，否则输出 No。

示例输入：
50 2 74

示例输出：
No', '{"gen": "print(random.randint(1,100),random.randint(1,100),random.randint(1,100))", "sol": "a,b,c=sorted(map(int,sys.stdin.read().split()))\\nprint(''Yes'' if a+b>c else ''No'')"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (34, '矩形面积与周长', '题目描述：
给定矩形的长 w 和宽 h，求它的面积与周长。

输入格式：
一行两个正整数 w、h（1 ≤ w, h ≤ 1000）。

输出格式：
一行输出两个整数，依次为面积和周长，用空格分隔。

示例输入：
395 15

示例输出：
5925 820', '{"gen": "print(random.randint(1,1000),random.randint(1,1000))", "sol": "w,h=map(int,sys.stdin.read().split())\\nprint(w*h,2*(w+h))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (35, '平方根整数部分', '题目描述：
给定非负整数 n，求 ⌊√n⌋，即 n 的算术平方根的整数部分。

输入格式：
一个整数 n（0 ≤ n ≤ 1000000000）。

输出格式：
输出一个整数，表示 ⌊√n⌋。

示例输入：
413705378

示例输出：
20339', '{"gen": "print(random.randint(0,1000000000))", "sol": "n=int(sys.stdin.read())\\nprint(math.isqrt(n))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (36, '统计能被3整除的数的个数', '题目描述：
给定 n 个整数，统计其中能被 3 整除的数的个数。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出一个整数，表示能被 3 整除的数的个数。

示例输入：
50
-97 47 -32 -29 -92 -27 14 68 19 76 -62 -35 -1 24 5 95 -49 36 -96 -68 -27 -24 -56 -24 3 -33 18 96 50 -19 -47 -65 35 53 -63 -90 2 53 45 3 87 84 -6 84 -20 52 -49 -4 -86 -10

示例输出：
19', '{"gen": "n=random.randint(1,100)\\na=[random.randint(-100,100) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nprint(sum(1 for x in a if x%3==0))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (37, '1到n的奇数之和', '题目描述：
计算 1 到 n 之间所有奇数的和。

输入格式：
一个整数 n（1 ≤ n ≤ 10000）。

输出格式：
输出一个整数，表示所有奇数的和。

示例输入：
6313

示例输出：
9966649', '{"gen": "print(random.randint(1,10000))", "sol": "n=int(sys.stdin.read())\\nk=(n+1)//2\\nprint(k*k)"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (38, 'n个数的乘积', '题目描述：
给定 n 个正整数，输出它们的乘积。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 5）。
第二行 n 个正整数（1 ≤ 每个数 ≤ 10），用空格分隔。

输出格式：
输出一个整数，表示乘积。

示例输入：
4
1 10 5 5

示例输出：
250', '{"gen": "n=random.randint(1,5)\\na=[random.randint(1,10) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\np=1\\nfor x in a:\\n    p*=x\\nprint(p)"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (39, '统计字符串中的数字字符个数', '题目描述：
给定一个由小写字母和数字组成的字符串，统计其中数字字符（0~9）的个数。

输入格式：
一行一个字符串，长度 1~50，只包含小写字母和数字。

输出格式：
输出一个整数，表示数字字符的个数。

示例输入：
arrcs23jqy50m8bistltzq3un

示例输出：
6', '{"gen": "n=random.randint(1,50)\\nprint(''''.join(random.choice(''abcdefghijklmnopqrstuvwxyz0123456789'') for _ in range(n)))", "sol": "s=sys.stdin.read().strip()\\nprint(sum(1 for ch in s if ch.isdigit()))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (40, '删除字符串中的空格', '题目描述：
给定一个由小写字母和空格组成的字符串，删除其中所有空格后输出。

输入格式：
一行字符串，包含 2~6 个小写单词，单词之间用一个空格分隔。

输出格式：
输出删除所有空格后的字符串。

示例输入：
s ibz ovo eimpny ra

示例输出：
sibzovoeimpnyra', '{"gen": "k=random.randint(2,6)\\nprint('' ''.join(''''.join(random.choice(''abcdefghijklmnopqrstuvwxyz'') for _ in range(random.randint(1,6))) for _ in range(k)))", "sol": "s=sys.stdin.read().strip()\\nprint(s.replace('' '',''''))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (41, '字符串首字母大写', '题目描述：
给定一个全小写的英文单词，将它的首字母变成大写后输出，其余字母保持不变。

输入格式：
一行一个全小写字母组成的单词，长度 1~20。

输出格式：
输出首字母大写后的单词。

示例输入：
asiibzjovowei

示例输出：
Asiibzjovowei', '{"gen": "n=random.randint(1,20)\\nprint(''''.join(random.choice(''abcdefghijklmnopqrstuvwxyz'') for _ in range(n)))", "sol": "s=sys.stdin.read().strip()\\nprint(s[0].upper()+s[1:])"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (42, '数组循环右移一位', '题目描述：
给定 n 个整数，将数组循环右移一位：最后一个元素移到最前面，其余元素依次后移。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 30）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
一行输出移动后的数组，用空格分隔。

示例输入：
13
-97 47 -32 -29 -92 -27 14 68 19 76 -62 -35 -1

示例输出：
-1 -97 47 -32 -29 -92 -27 14 68 19 76 -62 -35', '{"gen": "n=random.randint(1,30)\\na=[random.randint(-100,100) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nprint(*([a[-1]]+a[:-1]))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (43, '两个数之间的偶数和', '题目描述：
给定两个非负整数 L 和 R（L ≤ R），求闭区间 [L, R] 中所有偶数的和。

输入格式：
一行两个整数 L、R（0 ≤ L ≤ R ≤ 10000）。

输出格式：
输出一个整数，表示区间中偶数的和。

示例输入：
3156 3274

示例输出：
192900', '{"gen": "l=random.randint(0,5000)\\nr=random.randint(l,10000)\\nprint(l,r)", "sol": "l,r=map(int,sys.stdin.read().split())\\nprint(sum(x for x in range(l,r+1) if x%2==0))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (44, '数组元素加倍', '题目描述：
给定 n 个整数，把每个元素都乘以 2 后输出。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 30）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
一行输出加倍后的 n 个整数，用空格分隔。

示例输入：
13
-97 47 -32 -29 -92 -27 14 68 19 76 -62 -35 -1

示例输出：
-194 94 -64 -58 -184 -54 28 136 38 152 -124 -70 -2', '{"gen": "n=random.randint(1,30)\\na=[random.randint(-100,100) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nprint(*(x*2 for x in a))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (45, '完全平方数判断', '题目描述：
如果一个整数是某个整数的平方，则称它为完全平方数（0 也是完全平方数）。判断给定整数是否为完全平方数。

输入格式：
一个整数 n（0 ≤ n ≤ 1000000000）。

输出格式：
如果是完全平方数输出 Yes，否则输出 No。

示例输入：
413705378

示例输出：
No', '{"gen": "print(random.randint(0,1000000000))", "sol": "n=int(sys.stdin.read())\\nr=math.isqrt(n)\\nprint(''Yes'' if r*r==n else ''No'')"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (46, '统计单词个数', '题目描述：
给定一行由小写字母单词组成的句子，单词之间用一个空格分隔，统计单词的个数。

输入格式：
一行字符串，包含 1~10 个小写单词，单词之间用一个空格分隔。

输出格式：
输出一个整数，表示单词个数。

示例输入：
s ibz ovo eimpny ra jj jm

示例输出：
7', '{"gen": "k=random.randint(1,10)\\nprint('' ''.join(''''.join(random.choice(''abcdefghijklmnopqrstuvwxyz'') for _ in range(random.randint(1,6))) for _ in range(k)))", "sol": "print(len(sys.stdin.read().split()))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (47, 'n的位数', '题目描述：
给定一个正整数 n，输出它的十进制位数。

输入格式：
一个正整数 n（1 ≤ n ≤ 999999999）。

输出格式：
输出一个整数，表示 n 的位数。

示例输入：
413705379

示例输出：
9', '{"gen": "print(random.randint(1,999999999))", "sol": "print(len(sys.stdin.read().strip()))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (48, '最大字符', '题目描述：
给定一个只包含小写字母的字符串，输出其中按字典序最大的字符。

输入格式：
一行一个字符串，长度 1~30，只包含小写字母。

输出格式：
输出一个字符，表示字典序最大的字符。

示例输入：
asiibzjovowei

示例输出：
z', '{"gen": "n=random.randint(1,30)\\nprint(''''.join(random.choice(''abcdefghijklmnopqrstuvwxyz'') for _ in range(n)))", "sol": "print(max(sys.stdin.read().strip()))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (49, '比较两个字符串是否相等', '题目描述：
给定两个只包含小写字母的字符串，判断它们是否完全相同。

输入格式：
第一行一个字符串 s，第二行一个字符串 t（长度均为 1~20）。

输出格式：
如果两个字符串相等输出 Yes，否则输出 No。

示例输入：
asiibzj
voweimp

示例输出：
No', '{"gen": "n=random.randint(1,12)\\ns=''''.join(random.choice(''abcdefghijklmnopqrstuvwxyz'') for _ in range(n))\\nif random.random()<0.5:\\n    t=s\\nelse:\\n    t=''''.join(random.choice(''abcdefghijklmnopqrstuvwxyz'') for _ in range(n))\\n    if t==s:\\n        t=t[:-1]+random.choice([c for c in ''abcdefghijklmnopqrstuvwxyz'' if c!=t[-1]])\\nprint(s)\\nprint(t)", "sol": "lines=sys.stdin.read().splitlines()\\nprint(''Yes'' if lines[0]==lines[1] else ''No'')"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (50, '统计元音字母个数', '题目描述：
给定一个只包含小写字母的字符串，统计其中元音字母 a、e、i、o、u 出现的总次数。

输入格式：
一行一个字符串，长度 1~50，只包含小写字母。

输出格式：
输出一个整数，表示元音字母的个数。

示例输入：
asiibzjovoweimpnygraejjfj

示例输出：
9', '{"gen": "n=random.randint(1,50)\\nprint(''''.join(random.choice(''abcdefghijklmnopqrstuvwxyz'') for _ in range(n)))", "sol": "s=sys.stdin.read().strip()\\nprint(sum(1 for ch in s if ch in ''aeiou''))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (51, '2的幂判断', '题目描述：
如果一个正整数可以表示为 2 的整数次幂（2^0 = 1, 2^1 = 2, 2^2 = 4 ...），则称它为 2 的幂。判断给定正整数是否为 2 的幂。

输入格式：
一个正整数 n（1 ≤ n ≤ 1000000000）。

输出格式：
如果是 2 的幂输出 Yes，否则输出 No。

示例输入：
134217728

示例输出：
Yes', '{"gen": "if random.random()<0.4:\\n    print(2**random.randint(0,29))\\nelse:\\n    print(random.randint(1,1000000000))", "sol": "n=int(sys.stdin.read())\\nprint(''Yes'' if n>0 and (n&(n-1))==0 else ''No'')"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (52, '统计小于平均值的元素个数', '题目描述：
给定 n 个正整数，计算它们的平均值，统计有多少个元素严格小于平均值。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个正整数（1 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出一个整数，表示严格小于平均值的元素个数。

示例输入：
25
2 74 35 36 5 37 58 85 60 89 20 33 50 63 53 98 26 69 3 17 37 39 23 39 52

示例输出：
14', '{"gen": "n=random.randint(1,50)\\na=[random.randint(1,100) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\ntot=sum(a)\\nprint(sum(1 for x in a if x*n<tot))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (53, '数组相邻元素之和', '题目描述：
给定 n 个整数，输出相邻两个元素之和，共 n-1 个数。

输入格式：
第一行一个整数 n（2 ≤ n ≤ 30）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
一行输出 n-1 个整数，第 i 个数为 a[i] + a[i+1]，用空格分隔。

示例输入：
14
-97 47 -32 -29 -92 -27 14 68 19 76 -62 -35 -1 24

示例输出：
-50 15 -61 -121 -119 -13 82 87 95 14 -97 -36 23', '{"gen": "n=random.randint(2,30)\\na=[random.randint(-100,100) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nprint(*(a[i]+a[i+1] for i in range(n-1)))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (54, '字符串转小写', '题目描述：
给定一个由大小写英文字母组成的字符串，将其中的所有大写字母转换为小写字母后输出。

输入格式：
一行一个字符串，长度 1~30，只包含英文字母。

输出格式：
输出转换后的字符串。

示例输入：
aKrrcYsCQDSjq

示例输出：
akrrcyscqdsjq', '{"gen": "import string\\nn=random.randint(1,30)\\nprint(''''.join(random.choice(string.ascii_letters) for _ in range(n)))", "sol": "print(sys.stdin.read().strip().lower())"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (55, '数组中负数的和', '题目描述：
给定 n 个整数，求其中所有负数（小于 0 的数）的和。如果数组中没有负数，输出 0。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 100）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出一个整数，表示所有负数的和。

示例输入：
50
-97 47 -32 -29 -92 -27 14 68 19 76 -62 -35 -1 24 5 95 -49 36 -96 -68 -27 -24 -56 -24 3 -33 18 96 50 -19 -47 -65 35 53 -63 -90 2 53 45 3 87 84 -6 84 -20 52 -49 -4 -86 -10

示例输出：
-1211', '{"gen": "n=random.randint(1,100)\\na=[random.randint(-100,100) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\na=list(map(int,d[1:1+n]))\\nprint(sum(x for x in a if x<0))"}', 1, 10, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (56, '二分查找', '题目描述：
给定一个严格升序排列的整数数组 a 和一个目标值 x，使用二分查找找出 x 在数组中的下标（下标从 0 开始）。如果不存在，输出 -1。

输入格式：
第一行两个整数 n 和 x（1 ≤ n ≤ 30）。
第二行 n 个严格递增的整数（0 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出 x 在数组中的下标，不存在输出 -1。

示例输入：
17 2
1 4 19 25 32 34 35 36 49 52 57 59 62 73 84 88 97

示例输出：
-1', '{"gen": "n=random.randint(5,30)\\na=sorted(random.sample(range(0,100),n))\\nx=random.choice(a) if random.random()<0.7 else random.randint(0,100)\\nprint(n,x)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); x=int(d[1]); a=list(map(int,d[2:2+n]))\\nlo,hi=0,n-1; ans=-1\\nwhile lo<=hi:\\n    mid=(lo+hi)//2\\n    if a[mid]==x:\\n        ans=mid\\n        break\\n    if a[mid]<x:\\n        lo=mid+1\\n    else:\\n        hi=mid-1\\nprint(ans)"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (57, '两数之和的对数', '题目描述：
给定 n 个整数和一个目标值 target，统计有多少对下标 (i, j) 满足 i < j 且 a[i] + a[j] = target。

输入格式：
第一行两个整数 n 和 target（1 ≤ n ≤ 40，-40 ≤ target ≤ 40）。
第二行 n 个整数（-20 ≤ 每个数 ≤ 20），用空格分隔。

输出格式：
输出一个整数，表示满足条件的下标对数量。

示例输入：
29 18
-20 16 -3 -3 -18 -2 8 9 -11 -4 4 11 6 -8 14 -19 -12 -2 -1 -9 -1 5 -4 9 17 0 -7 -12 13

示例输出：
3', '{"gen": "n=random.randint(5,40)\\na=[random.randint(-20,20) for _ in range(n)]\\nt=random.randint(-20,20)\\nprint(n,t)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); t=int(d[1]); a=list(map(int,d[2:2+n]))\\ncnt=0\\nfor i in range(n):\\n    for j in range(i+1,n):\\n        if a[i]+a[j]==t:\\n            cnt+=1\\nprint(cnt)"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (58, '逆序对个数', '题目描述：
对于数组 a，如果 i < j 且 a[i] > a[j]，则称 (i, j) 为一个逆序对。给定互不相同的 n 个整数，求逆序对的总数。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 60）。
第二行 n 个互不相同的整数（1 ≤ 每个数 ≤ 200），用空格分隔。

输出格式：
输出一个整数，表示逆序对的个数。

示例输入：
29
4 148 69 72 9 74 115 169 120 177 39 66 100 125 106 52 137 5 33 194 77 45 179 104 68 119 151 82 54

示例输出：
185', '{"gen": "n=random.randint(5,60)\\na=random.sample(range(1,200),n)\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); a=list(map(int,d[1:1+n]))\\ncnt=0\\nfor i in range(n):\\n    for j in range(i+1,n):\\n        if a[i]>a[j]:\\n            cnt+=1\\nprint(cnt)"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (59, '最长公共前缀', '题目描述：
给定 n 个只包含小写字母的字符串，求它们的最长公共前缀。如果不存在公共前缀，输出「无」。

输入格式：
第一行一个整数 n（2 ≤ n ≤ 6）。
接下来 n 行，每行一个字符串，长度 1~8。

输出格式：
输出最长公共前缀；若不存在公共前缀，输出 无。

示例输入：
5
s
ibzjo
weimpnyg
e
jfjmi

示例输出：
无', '{"gen": "n=random.randint(2,6)\\nws=[''''.join(random.choice(''abcdefghijklmnopqrstuvwxyz'') for _ in range(random.randint(1,8))) for _ in range(n)]\\nprint(n)\\nfor w in ws: print(w)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); ws=d[1:1+n]\\np=ws[0]\\nfor w in ws[1:]:\\n    while not w.startswith(p):\\n        p=p[:-1]\\nprint(p if p else ''无'')"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (60, '有效的括号', '题目描述：
给定一个只由 ( ) [ ] { } 六种字符组成的字符串，判断括号是否有效。有效需满足：左括号必须用相同类型的右括号闭合，且左括号必须以正确的顺序闭合。

输入格式：
一行一个字符串，长度为偶数（2 ≤ 长度 ≤ 30）。

输出格式：
如果括号有效输出 Yes，否则输出 No。

示例输入：
({[[([]}]})[]]

示例输出：
No', '{"gen": "n=random.randint(1,15)*2\\nprint(''''.join(random.choice(''()[]{}'') for _ in range(n)))", "sol": "s=sys.stdin.read().strip()\\npairs={'')'':''('','']'':''['',''}'':''{''}\\nst=[]\\nok=True\\nfor ch in s:\\n    if ch in ''([{'':\\n        st.append(ch)\\n    else:\\n        if not st or st[-1]!=pairs[ch]:\\n            ok=False\\n            break\\n        st.pop()\\nprint(''Yes'' if ok and not st else ''No'')"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (61, '合并两个有序数组', '题目描述：
给定两个按非递减顺序排列的整数数组 a 和 b，将它们合并为一个仍然非递减的有序数组并输出。

输入格式：
第一行两个整数 n、m（1 ≤ n, m ≤ 20）。
第二行 n 个整数，表示数组 a。
第三行 m 个整数，表示数组 b。

输出格式：
一行输出合并后的 n+m 个整数，用空格分隔。

示例输入：
13 1
-46 -31 -18 -16 -15 -14 -1 7 9 23 34 38 50
12

示例输出：
-46 -31 -18 -16 -15 -14 -1 7 9 12 23 34 38 50', '{"gen": "n=random.randint(1,20); m=random.randint(1,20)\\na=sorted(random.randint(-50,50) for _ in range(n))\\nb=sorted(random.randint(-50,50) for _ in range(m))\\nprint(n,m)\\nprint(*a)\\nprint(*b)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); m=int(d[1])\\na=list(map(int,d[2:2+n])); b=list(map(int,d[2+n:2+n+m]))\\nprint(*(sorted(a+b)))"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (62, '数组循环右移k位', '题目描述：
给定 n 个整数和一个非负整数 k，将数组循环右移 k 位后输出。例如 [1,2,3,4,5] 右移 2 位得到 [4,5,1,2,3]。

输入格式：
第一行两个整数 n、k（1 ≤ n ≤ 30，0 ≤ k ≤ 50）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
一行输出循环右移后的数组，用空格分隔。

示例输入：
13 0
47 -32 -29 -92 -27 14 68 19 76 -62 -35 -1 24

示例输出：
47 -32 -29 -92 -27 14 68 19 76 -62 -35 -1 24', '{"gen": "n=random.randint(1,30); k=random.randint(0,50)\\na=[random.randint(-100,100) for _ in range(n)]\\nprint(n,k)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); k=int(d[1]); a=list(map(int,d[2:2+n]))\\nk%=n\\nprint(*(a[-k:]+a[:-k] if k else a))"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (63, '多数元素', '题目描述：
给定一个长度为奇数的整数数组，其中有一个数出现的次数严格超过数组长度的一半，求这个数。

输入格式：
第一行一个奇数 n（3 ≤ n ≤ 31）。
第二行 n 个整数（1 ≤ 每个数 ≤ 20），用空格分隔。

输出格式：
输出出现次数超过一半的那个数。

示例输入：
15
10 1 1 1 1 1 1 1 1 1 1 3 1 1 11

示例输出：
1', '{"gen": "n=random.choice([9,11,13,15,17])\\nm=random.randint(1,20)\\ncnt=random.randint(n//2+1,n)\\nothers=[random.choice([x for x in range(1,21) if x!=m]) for _ in range(n-cnt)]\\na=[m]*cnt+others\\nrandom.shuffle(a)\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); a=list(map(int,d[1:1+n]))\\na.sort()\\nprint(a[n//2])"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (64, '缺失的数字', '题目描述：
给定 n 个互不相同的整数，它们是从 1 到 n+1 这 n+1 个整数中去掉一个数后剩下的。求被去掉的那个数。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个整数（1 ≤ 每个数 ≤ n+1），用空格分隔。

输出格式：
输出缺失的那个整数。

示例输入：
29
13 26 22 7 8 18 9 12 25 21 4 2 30 5 19 15 17 14 27 6 24 23 16 11 3 28 10 20 29

示例输出：
1', '{"gen": "n=random.randint(5,50)\\nmissing=random.randint(1,n+1)\\na=[x for x in range(1,n+2) if x!=missing]\\nrandom.shuffle(a)\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); a=list(map(int,d[1:1+n]))\\nprint(sum(range(1,n+2))-sum(a))"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (65, '移动零', '题目描述：
给定 n 个整数，将所有 0 移动到数组末尾，同时保持非零元素的相对顺序不变，输出移动后的数组。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 30）。
第二行 n 个整数（-100 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
一行输出移动后的数组，用空格分隔。

示例输入：
17
0 -15 0 0 9 -31 0 2 18 0 0 0 -12 9 25 -33 -32

示例输出：
-15 9 -31 2 18 -12 9 25 -33 -32 0 0 0 0 0 0 0', '{"gen": "n=random.randint(5,30)\\na=[0 if random.random()<0.3 else random.randint(-50,50) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); a=list(map(int,d[1:1+n]))\\nnz=[x for x in a if x!=0]\\nprint(*(nz+[0]*(n-len(nz))))"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (66, '最大子数组和', '题目描述：
给定 n 个整数，找到一个具有最大和的连续子数组（至少包含一个元素），输出这个最大和。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 40）。
第二行 n 个整数（-50 ≤ 每个数 ≤ 50），用空格分隔。

输出格式：
输出一个整数，表示最大连续子数组的和。

示例输入：
25
-49 23 -16 -15 -46 50 -14 7 34 9 38 -31 -18 -1 12 2 47 -25 18 -48 -34 -14 -12 -28 -12

示例输出：
135', '{"gen": "n=random.randint(1,40)\\na=[random.randint(-50,50) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); a=list(map(int,d[1:1+n]))\\nbest=cur=a[0]\\nfor x in a[1:]:\\n    cur=max(x,cur+x)\\n    best=max(best,cur)\\nprint(best)"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (67, '爬楼梯', '题目描述：
楼梯共有 n 阶，每次可以向上爬 1 阶或 2 阶，问爬到顶层共有多少种不同的方法。

输入格式：
一个整数 n（1 ≤ n ≤ 30）。

输出格式：
输出一个整数，表示不同的方法数。

示例输入：
13

示例输出：
377', '{"gen": "print(random.randint(1,30))", "sol": "n=int(sys.stdin.read())\\na,b=1,1\\nfor _ in range(n):\\n    a,b=b,a+b\\nprint(a)"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (68, '零钱兑换方案数', '题目描述：
给定 n 种面值的硬币（每种硬币数量无限）和一个总金额 amount，求凑出该金额的硬币组合方案数。组合不计顺序，例如 1+2 与 2+1 视为同一种方案。

输入格式：
第一行两个整数 n 和 amount（1 ≤ n ≤ 4，1 ≤ amount ≤ 50）。
第二行 n 个互不相同的硬币面值（1 ≤ 面值 ≤ 10），用空格分隔。

输出格式：
输出一个整数，表示方案数。

示例输入：
4 19
1 5 9 10

示例输出：
11', '{"gen": "n=random.randint(1,4)\\ncoins=sorted(random.sample(range(1,11),n))\\namount=random.randint(1,50)\\nprint(n,amount)\\nprint(*coins)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); amount=int(d[1]); coins=list(map(int,d[2:2+n]))\\ndp=[0]*(amount+1)\\ndp[0]=1\\nfor c in coins:\\n    for x in range(c,amount+1):\\n        dp[x]+=dp[x-c]\\nprint(dp[amount])"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (69, '矩阵转置', '题目描述：
给定一个 m 行 n 列的矩阵，输出它的转置矩阵（n 行 m 列）。

输入格式：
第一行两个整数 m、n（1 ≤ m, n ≤ 6）。
接下来 m 行，每行 n 个整数（1 ≤ 每个数 ≤ 99），用空格分隔。

输出格式：
输出转置后的矩阵，共 n 行，每行 m 个整数，用空格分隔。

示例输入：
4 1
74
35
36
5

示例输出：
74 35 36 5', '{"gen": "m=random.randint(1,6); n=random.randint(1,6)\\nprint(m,n)\\nfor _ in range(m):\\n    print(*[random.randint(1,99) for _ in range(n)])", "sol": "d=sys.stdin.read().split()\\nm=int(d[0]); n=int(d[1]); vals=list(map(int,d[2:2+m*n]))\\nmat=[vals[i*n:(i+1)*n] for i in range(m)]\\nfor j in range(n):\\n    print('' ''.join(str(mat[i][j]) for i in range(m)))"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (70, '矩阵主对角线元素之和', '题目描述：
给定一个 n×n 的矩阵，求其主对角线上所有元素的和（即第 i 行第 i 列的元素，i 从 1 开始）。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 8）。
接下来 n 行，每行 n 个整数（1 ≤ 每个数 ≤ 99），用空格分隔。

输出格式：
输出一个整数，表示主对角线元素之和。

示例输入：
7
2 74 35 36 5 37 58
85 60 89 20 33 50 63
53 98 26 69 3 17 37
39 23 39 52 34 60 99
76 41 27 18 68 77 19
6 52 77 73 52 94 93
48 93 41 77 26 49 8

示例输出：
310', '{"gen": "n=random.randint(1,8)\\nprint(n)\\nfor _ in range(n):\\n    print(*[random.randint(1,99) for _ in range(n)])", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); vals=list(map(int,d[1:1+n*n]))\\nprint(sum(vals[i*n+i] for i in range(n)))"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (71, '杨辉三角第n行', '题目描述：
杨辉三角（帕斯卡三角）第 1 行为 1，之后每一行的每个数等于它上方两数之和，每行两端都是 1。给定 n，输出杨辉三角的第 n 行。

输入格式：
一个整数 n（1 ≤ n ≤ 15）。

输出格式：
一行输出第 n 行的所有数，用空格分隔。

示例输入：
7

示例输出：
1 6 15 20 15 6 1', '{"gen": "print(random.randint(1,15))", "sol": "n=int(sys.stdin.read())\\nrow=[1]\\nfor _ in range(n-1):\\n    row=[1]+[row[i]+row[i-1] for i in range(1,len(row))]+[1]\\nprint(*row)"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (72, '最长连续递增子序列长度', '题目描述：
给定 n 个整数，求最长的一段连续且严格递增的子数组的长度。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 50）。
第二行 n 个整数（1 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出一个整数，表示最长连续递增段的长度。

示例输入：
25
2 74 35 36 5 37 58 85 60 89 20 33 50 63 53 98 26 69 3 17 37 39 23 39 52

示例输出：
4', '{"gen": "n=random.randint(1,50)\\na=[random.randint(1,100) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); a=list(map(int,d[1:1+n]))\\nbest=cur=1\\nfor i in range(1,n):\\n    cur=cur+1 if a[i]>a[i-1] else 1\\n    if cur>best:\\n        best=cur\\nprint(best)"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (73, '两个数组的交集', '题目描述：
给定两个整数数组 a 和 b，求它们的交集，交集中的元素需要去重并按升序排列。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 15），第二行 n 个整数（1 ≤ 每个数 ≤ 20）。
第三行一个整数 m（1 ≤ m ≤ 15），第四行 m 个整数（1 ≤ 每个数 ≤ 20）。

输出格式：
一行输出去重升序后的交集元素，用空格分隔；若交集为空则输出空行。

示例输入：
7
19 9 9 2 10 15 15
1
5

示例输出：
', '{"gen": "n=random.randint(1,15); m=random.randint(1,15)\\na=[random.randint(1,20) for _ in range(n)]\\nb=[random.randint(1,20) for _ in range(m)]\\nprint(n); print(*a); print(m); print(*b)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); a=list(map(int,d[1:1+n]))\\nm=int(d[1+n]); b=list(map(int,d[2+n:2+n+m]))\\nprint(*sorted(set(a)&set(b)))"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (74, '出现次数最多的数', '题目描述：
给定 n 个整数，求其中出现次数最多的数及其出现次数。若多个数出现次数并列最多，取数值最小的那个。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 40）。
第二行 n 个整数（1 ≤ 每个数 ≤ 10），用空格分隔。

输出格式：
一行输出两个整数，依次为出现次数最多的数和它的出现次数，用空格分隔。

示例输入：
29
1 10 5 5 1 5 8 8 3 5 7 8 7 4 9 1 3 5 5 3 5 7 5 8 10 6 4 3 9

示例输出：
5 8', '{"gen": "n=random.randint(5,40)\\na=[random.randint(1,10) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); a=list(map(int,d[1:1+n]))\\ncnt={}\\nfor x in a:\\n    cnt[x]=cnt.get(x,0)+1\\nbest=min(cnt,key=lambda k:(-cnt[k],k))\\nprint(best,cnt[best])"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (75, '字符串压缩', '题目描述：
使用字符重复的次数来压缩字符串：连续相同的字符 c 连续出现 k 次，若 k = 1 则只输出 c，否则输出 c 后紧跟数字 k。例如 aabbbcc 压缩为 a2b3c2。

输入格式：
一行一个只包含小写字母的字符串，长度 1~30。

输出格式：
输出压缩后的字符串。

示例输入：
accacddbcdddb

示例输出：
ac2acd2bcd3b', '{"gen": "n=random.randint(1,30)\\nprint(''''.join(random.choice(''abcd'') for _ in range(n)))", "sol": "s=sys.stdin.read().strip()\\nout=[]; i=0\\nwhile i<len(s):\\n    j=i\\n    while j<len(s) and s[j]==s[i]:\\n        j+=1\\n    c=j-i\\n    out.append(s[i]+(str(c) if c>1 else ''''))\\n    i=j\\nprint(''''.join(out))"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (76, '第一个不重复的字符', '题目描述：
给定一个只包含小写字母的字符串，找出第一个只出现一次的字符。如果不存在这样的字符，输出 -1。

输入格式：
一行一个字符串，长度 1~20，只包含小写字母。

输出格式：
输出第一个不重复的字符；若不存在，输出 -1。

示例输入：
aeccacdfdfbcdddbe

示例输出：
-1', '{"gen": "n=random.randint(5,20)\\nprint(''''.join(random.choice(''abcdef'') for _ in range(n)))", "sol": "s=sys.stdin.read().strip()\\nans=-1\\nfor ch in s:\\n    if s.count(ch)==1:\\n        ans=ch\\n        break\\nprint(ans)"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (77, '区间合并', '题目描述：
给定 n 个整数区间 [l, r]，将所有有重叠（端点相交也算重叠）的区间合并，输出合并后区间的个数。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 15）。
接下来 n 行，每行两个整数 l、r（1 ≤ l ≤ r ≤ 50）。

输出格式：
输出一个整数，表示合并后区间的个数。

示例输入：
7
1 10
9 13
2 6
30 37
22 29
23 25
9 15

示例输出：
3', '{"gen": "n=random.randint(1,15)\\nsegs=[]\\nfor _ in range(n):\\n    l=random.randint(1,30)\\n    segs.append((l,l+random.randint(0,10)))\\nprint(n)\\nfor l,r in segs:\\n    print(l,r)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0])\\nsegs=[]\\nidx=1\\nfor _ in range(n):\\n    l=int(d[idx]); r=int(d[idx+1]); idx+=2\\n    segs.append((l,r))\\nsegs.sort()\\ncnt=0; cur_r=-1\\nfor l,r in segs:\\n    if cnt==0 or l>cur_r:\\n        cnt+=1; cur_r=r\\n    elif r>cur_r:\\n        cur_r=r\\nprint(cnt)"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (78, '判断子序列', '题目描述：
给定两个只包含小写字母的字符串 s 和 t，判断 s 是否为 t 的子序列。子序列指从 t 中删除若干字符（也可以不删除）后，不改变剩余字符相对位置能得到 s。

输入格式：
第一行一个字符串 s（长度 1~10）。
第二行一个字符串 t（长度 1~20）。

输出格式：
如果 s 是 t 的子序列输出 Yes，否则输出 No。

示例输入：
cbbabbc
bcabb

示例输出：
No', '{"gen": "n=random.randint(1,10); m=random.randint(5,20)\\ns=''''.join(random.choice(''abc'') for _ in range(n))\\nt=''''.join(random.choice(''abc'') for _ in range(m))\\nprint(s)\\nprint(t)", "sol": "lines=sys.stdin.read().split()\\ns,t=lines[0],lines[1]\\ni=0\\nfor ch in t:\\n    if i<len(s) and s[i]==ch:\\n        i+=1\\nprint(''Yes'' if i==len(s) else ''No'')"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (79, '阶乘末尾零的个数', '题目描述：
给定非负整数 n，求 n!（n 的阶乘）的十进制表示末尾有多少个连续的零。

输入格式：
一个整数 n（0 ≤ n ≤ 1000000）。

输出格式：
输出一个整数，表示末尾零的个数。

示例输入：
404009

示例输出：
100999', '{"gen": "print(random.randint(0,1000000))", "sol": "n=int(sys.stdin.read())\\nc=0\\nwhile n:\\n    n//=5\\n    c+=n\\nprint(c)"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (80, '数组中的第k大元素', '题目描述：
给定 n 个互不相同的整数和整数 k，求数组中第 k 大的元素（按从大到小排序后的第 k 个，k 从 1 开始）。

输入格式：
第一行两个整数 n、k（1 ≤ k ≤ n ≤ 30）。
第二行 n 个互不相同的整数（1 ≤ 每个数 ≤ 1000），用空格分隔。

输出格式：
输出一个整数，表示第 k 大的元素。

示例输入：
17 1
870 591 275 286 35 806 295 935 458 675 479 705 155 262 926 398 497

示例输出：
935', '{"gen": "n=random.randint(5,30); k=random.randint(1,n)\\na=random.sample(range(1,1001),n)\\nprint(n,k)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); k=int(d[1]); a=list(map(int,d[2:2+n]))\\nprint(sorted(a,reverse=True)[k-1])"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (81, '快乐数', '题目描述：
对于一个正整数，每一次将该数替换为它各位数字的平方和，然后重复这个过程。如果最终能变成 1，则称这个数为快乐数；如果过程会无限循环且始终到不了 1，则不是快乐数。判断给定数是否为快乐数。

输入格式：
一个正整数 n（1 ≤ n ≤ 999）。

输出格式：
如果是快乐数输出 Yes，否则输出 No。

示例输入：
395

示例输出：
No', '{"gen": "print(random.randint(1,999))", "sol": "n=int(sys.stdin.read())\\nseen=set()\\nwhile n!=1 and n not in seen:\\n    seen.add(n)\\n    n=sum(int(c)*int(c) for c in str(n))\\nprint(''Yes'' if n==1 else ''No'')"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (82, '只出现一次的数字', '题目描述：
给定一个长度为奇数的整数数组，其中只有一个数出现一次，其余每个数都恰好出现两次。找出只出现一次的那个数。

输入格式：
第一行一个奇数 n（3 ≤ n ≤ 31）。
第二行 n 个整数（1 ≤ 每个数 ≤ 50），用空格分隔。

输出格式：
输出只出现一次的那个数。

示例输入：
11
3 1 48 37 19 37 48 3 18 19 18

示例输出：
1', '{"gen": "n=random.choice([5,7,9,11])\\nvals=random.sample(range(1,51),(n+1)//2)\\na=[vals[0]]+vals[1:]+vals[1:]\\nrandom.shuffle(a)\\nprint(n)\\nprint(*a)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); a=list(map(int,d[1:1+n]))\\nx=0\\nfor v in a:\\n    x^=v\\nprint(x)"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (83, '加一', '题目描述：
给定一个由若干位数字组成的非负整数（以数组形式给出，最高位不为 0），将这个整数加一后输出。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 8）。
第二行 n 个数字（0~9），用空格分隔，第一个数字不为 0。

输出格式：
输出加一后的结果（直接输出数字，不带空格）。

示例输入：
7
1 9 4 4 0 4 7

示例输出：
1944048', '{"gen": "n=random.randint(1,8)\\ndigits=[random.randint(1,9)]+[random.randint(0,9) for _ in range(n-1)]\\nprint(n)\\nprint(*digits)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); res=list(map(int,d[1:1+n]))\\ni=n-1\\nwhile i>=0 and res[i]==9:\\n    res[i]=0\\n    i-=1\\nif i>=0:\\n    res[i]+=1\\nelse:\\n    res=[1]+res\\nprint(''''.join(map(str,res)))"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (84, '字符串转整数', '题目描述：
实现一个简化的字符串转整数函数：读入一行字符串，按以下规则转换：忽略开头的空格；接着可选一个 ''+'' 或 ''-'' 号；然后读取尽可能多的连续数字字符；遇到非数字字符或字符串结束时停止；如果读不到任何数字，结果为 0。数字部分保证不超过 5 位，不会溢出。

输入格式：
一行一个字符串（长度 1~20，由空格、正负号、数字和小写字母组成），保证在忽略前导空格和符号后至少能读到一个数字或直接没有数字。

输出格式：
输出转换得到的整数。

示例输入：
   75527 xyz

示例输出：
75527', '{"gen": "sp='' ''*random.randint(0,3)\\nsign=random.choice(['''',''+'',''-''])\\nnum=str(random.randint(0,99999))\\nsuffix=random.choice(['''',''abc'','' xyz'',''!''])\\nprint(sp+sign+num+suffix)", "sol": "line=sys.stdin.read().splitlines()[0]\\ni=0\\nwhile i<len(line) and line[i]=='' '':\\n    i+=1\\nsign=1\\nif i<len(line) and line[i] in ''+-'':\\n    if line[i]==''-'':\\n        sign=-1\\n    i+=1\\nj=i\\nwhile j<len(line) and line[j].isdigit():\\n    j+=1\\nprint(sign*int(line[i:j]) if j>i else 0)"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (85, '分发饼干', '题目描述：
有 n 个孩子和 m 块饼干。第 i 个孩子的胃口值为 g[i]，第 j 块饼干的大小为 s[j]。每块饼干最多分给一个孩子，每个孩子最多得到一块饼干；只有当饼干大小不小于孩子胃口时，孩子才会满足。求最多能让多少个孩子满足。

输入格式：
第一行两个整数 n、m（1 ≤ n, m ≤ 20）。
第二行 n 个整数，表示每个孩子的胃口（1 ≤ 胃口 ≤ 20）。
第三行 m 个整数，表示每块饼干的大小（1 ≤ 大小 ≤ 20）。

输出格式：
输出一个整数，表示最多能满足的孩子数量。

示例输入：
13 1
19 9 9 2 10 15 15 5 9 13 16 14 7
18

示例输出：
1', '{"gen": "n=random.randint(1,20); m=random.randint(1,20)\\ng=[random.randint(1,20) for _ in range(n)]\\ns=[random.randint(1,20) for _ in range(m)]\\nprint(n,m); print(*g); print(*s)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); m=int(d[1])\\ng=sorted(map(int,d[2:2+n])); s=sorted(map(int,d[2+n:2+n+m]))\\ni=j=cnt=0\\nwhile i<n and j<m:\\n    if s[j]>=g[i]:\\n        cnt+=1; i+=1; j+=1\\n    else:\\n        j+=1\\nprint(cnt)"}', 2, 15, 1000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (86, '最长递增子序列', '题目描述：
给定 n 个整数，求最长严格递增子序列的长度。子序列不要求连续，但必须保持原有相对顺序。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 60）。
第二行 n 个整数（1 ≤ 每个数 ≤ 100），用空格分隔。

输出格式：
输出一个整数，表示最长严格递增子序列的长度。

示例输入：
34
2 74 35 36 5 37 58 85 60 89 20 33 50 63 53 98 26 69 3 17 37 39 23 39 52 34 60 99 76 41 27 18 68 77

示例输出：
10', '{"gen": "n=random.randint(10,60)\\na=[random.randint(1,100) for _ in range(n)]\\nprint(n)\\nprint(*a)", "sol": "import bisect\\nd=sys.stdin.read().split()\\nn=int(d[0]); a=list(map(int,d[1:1+n]))\\ntails=[]\\nfor x in a:\\n    i=bisect.bisect_left(tails,x)\\n    if i==len(tails):\\n        tails.append(x)\\n    else:\\n        tails[i]=x\\nprint(len(tails))"}', 3, 20, 2000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (87, '最长公共子序列', '题目描述：
给定两个只包含小写字母的字符串 s 和 t，求它们的最长公共子序列的长度（子序列不要求连续）。

输入格式：
第一行一个字符串 s（长度 1~40）。
第二行一个字符串 t（长度 1~40）。

输出格式：
输出一个整数，表示最长公共子序列的长度。

示例输入：
ccacddbcdddbabccb
cdcdc

示例输出：
5', '{"gen": "n=random.randint(5,25); m=random.randint(5,25)\\nprint(''''.join(random.choice(''abcd'') for _ in range(n)))\\nprint(''''.join(random.choice(''abcd'') for _ in range(m)))", "sol": "lines=sys.stdin.read().split()\\ns,t=lines[0],lines[1]\\ndp=[[0]*(len(t)+1) for _ in range(len(s)+1)]\\nfor i in range(1,len(s)+1):\\n    for j in range(1,len(t)+1):\\n        if s[i-1]==t[j-1]:\\n            dp[i][j]=dp[i-1][j-1]+1\\n        elif dp[i-1][j]>=dp[i][j-1]:\\n            dp[i][j]=dp[i-1][j]\\n        else:\\n            dp[i][j]=dp[i][j-1]\\nprint(dp[len(s)][len(t)])"}', 3, 20, 2000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (88, '编辑距离', '题目描述：
给定两个只包含小写字母的字符串 s 和 t，求将 s 转换成 t 所使用的最少操作数。每次可以执行以下三种操作之一：插入一个字符、删除一个字符、替换一个字符。

输入格式：
第一行一个字符串 s（长度 1~40）。
第二行一个字符串 t（长度 1~40）。

输出格式：
输出一个整数，表示最少操作数。

示例输入：
ccacddbcdddbabc
cbc

示例输出：
12', '{"gen": "n=random.randint(3,20); m=random.randint(3,20)\\nprint(''''.join(random.choice(''abcd'') for _ in range(n)))\\nprint(''''.join(random.choice(''abcd'') for _ in range(m)))", "sol": "lines=sys.stdin.read().split()\\ns,t=lines[0],lines[1]\\nn=len(s); m=len(t)\\ndp=list(range(m+1))\\nfor i in range(1,n+1):\\n    prev=dp[0]\\n    dp[0]=i\\n    for j in range(1,m+1):\\n        tmp=dp[j]\\n        if s[i-1]==t[j-1]:\\n            dp[j]=prev\\n        else:\\n            dp[j]=1+min(prev,dp[j],dp[j-1])\\n        prev=tmp\\nprint(dp[m])"}', 3, 20, 2000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (89, '0-1背包', '题目描述：
有 n 件物品和一个容量为 W 的背包。第 i 件物品的重量为 w[i]，价值为 v[i]，每件物品最多只能选一次。求在不超过背包容量的前提下能获得的最大总价值。

输入格式：
第一行两个整数 n、W（1 ≤ n ≤ 12，1 ≤ W ≤ 50）。
接下来 n 行，每行两个整数 w[i]、v[i]（1 ≤ w[i] ≤ 15，1 ≤ v[i] ≤ 30）。

输出格式：
输出一个整数，表示最大总价值。

示例输入：
9 5
14 19
5 9
1 26
5 30
8 22
8 23
3 9
15 13
8 29

示例输出：
35', '{"gen": "n=random.randint(3,12); W=random.randint(5,50)\\nprint(n,W)\\nfor _ in range(n):\\n    print(random.randint(1,15),random.randint(1,30))", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); W=int(d[1])\\ndp=[0]*(W+1)\\nidx=2\\nfor _ in range(n):\\n    w=int(d[idx]); v=int(d[idx+1]); idx+=2\\n    for c in range(W,w-1,-1):\\n        if dp[c-w]+v>dp[c]:\\n            dp[c]=dp[c-w]+v\\nprint(dp[W])"}', 3, 20, 2000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (90, '最长回文子串长度', '题目描述：
给定一个只包含小写字母的字符串，求它的最长回文子串的长度（子串要求连续）。

输入格式：
一行一个字符串，长度 1~50。

输出格式：
输出一个整数，表示最长回文子串的长度。

示例输入：
accacddbcdddbabccbcdcdcbb

示例输出：
7', '{"gen": "n=random.randint(1,50)\\nprint(''''.join(random.choice(''abcd'') for _ in range(n)))", "sol": "s=sys.stdin.read().strip()\\nn=len(s); best=0\\nfor c in range(n):\\n    l=r=c\\n    while l>=0 and r<n and s[l]==s[r]:\\n        best=max(best,r-l+1); l-=1; r+=1\\n    l=c; r=c+1\\n    while l>=0 and r<n and s[l]==s[r]:\\n        best=max(best,r-l+1); l-=1; r+=1\\nprint(best)"}', 3, 20, 2000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (91, '无重复字符的最长子串', '题目描述：
给定一个只包含小写字母的字符串，找出其中不含重复字符的最长子串的长度（子串要求连续）。

输入格式：
一行一个字符串，长度 1~80。

输出格式：
输出一个整数，表示最长无重复字符子串的长度。

示例输入：
aeeaehhceghgdaceecegehfdccaggffdgafcbachaebcehbeac

示例输出：
6', '{"gen": "n=random.randint(1,80)\\nprint(''''.join(random.choice(''abcdefgh'') for _ in range(n)))", "sol": "s=sys.stdin.read().strip()\\nlast={}; start=0; best=0\\nfor i,ch in enumerate(s):\\n    if ch in last and last[ch]>=start:\\n        start=last[ch]+1\\n    last[ch]=i\\n    if i-start+1>best:\\n        best=i-start+1\\nprint(best)"}', 3, 20, 2000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (92, '岛屿数量', '题目描述：
给定一个由字符 0 和 1 组成的 m 行 n 列网格，1 表示陆地，0 表示水域。岛屿由四方向（上下左右）相邻的陆地连接而成，求网格中岛屿的数量。

输入格式：
第一行两个整数 m、n（1 ≤ m, n ≤ 8）。
接下来 m 行，每行一个长度为 n 的 01 字符串，表示网格的一行。

输出格式：
输出一个整数，表示岛屿数量。

示例输入：
6 3
011
100
011
000
111
011

示例输出：
4', '{"gen": "m=random.randint(3,8); n=random.randint(3,8)\\nprint(m,n)\\nfor _ in range(m):\\n    print(''''.join(''1'' if random.random()<0.4 else ''0'' for _ in range(n)))", "sol": "lines=sys.stdin.read().split()\\nm=int(lines[0]); n=int(lines[1])\\ng=[list(lines[2+i]) for i in range(m)]\\ncnt=0\\nfor i in range(m):\\n    for j in range(n):\\n        if g[i][j]==''1'':\\n            cnt+=1; g[i][j]=''0''; st=[(i,j)]\\n            while st:\\n                x,y=st.pop()\\n                for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):\\n                    nx,ny=x+dx,y+dy\\n                    if 0<=nx<m and 0<=ny<n and g[nx][ny]==''1'':\\n                        g[nx][ny]=''0''; st.append((nx,ny))\\nprint(cnt)"}', 3, 20, 2000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (93, '课程表', '题目描述：
某个专业共有 numCourses 门课程，编号为 1 到 numCourses。先修关系用若干对 (a, b) 表示：要学习课程 a，必须先完成课程 b。判断是否可以完成所有课程（即先修关系中不存在环）。

输入格式：
第一行两个整数 numCourses、m（1 ≤ numCourses ≤ 10，0 ≤ m ≤ 12）。
接下来 m 行，每行两个整数 a、b，表示学习 a 之前必须先学 b。

输出格式：
如果可以完成所有课程输出 Yes，否则输出 No。

示例输入：
7 2
4 2
7 2

示例输出：
Yes', '{"gen": "n=random.randint(4,10); m=random.randint(3,12)\\nedges=[]\\nfor _ in range(m):\\n    if random.random()<0.75:\\n        a=random.randint(2,n); b=random.randint(1,a-1)\\n    else:\\n        a=random.randint(1,n); b=random.randint(1,n)\\n        if a==b:\\n            continue\\n    edges.append((a,b))\\nprint(n,len(edges))\\nfor a,b in edges:\\n    print(a,b)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); m=int(d[1])\\nadj=[[] for _ in range(n+1)]; indeg=[0]*(n+1)\\nidx=2\\nfor _ in range(m):\\n    a=int(d[idx]); b=int(d[idx+1]); idx+=2\\n    adj[b].append(a); indeg[a]+=1\\nq=[i for i in range(1,n+1) if indeg[i]==0]\\nseen=0\\nwhile q:\\n    u=q.pop(); seen+=1\\n    for v in adj[u]:\\n        indeg[v]-=1\\n        if indeg[v]==0:\\n            q.append(v)\\nprint(''Yes'' if seen==n else ''No'')"}', 3, 20, 2000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (94, '单源最短路径', '题目描述：
给定一个 n 个节点、m 条边的无向带权连通图（节点编号 1 到 n），边权均为正整数。求从起点 s 到每个节点的最短路径长度。

输入格式：
第一行三个整数 n、m、s（2 ≤ n ≤ 10，1 ≤ m ≤ 20）。
接下来 m 行，每行三个整数 u、v、w，表示节点 u 与 v 之间有一条长度为 w 的边（1 ≤ w ≤ 20）。

输出格式：
一行输出 n 个整数，依次表示从 s 到节点 1、2、...、n 的最短距离，用空格分隔。

示例输入：
7 9 2
2 7 18
2 3 9
3 7 6
4 7 16
2 6 9
4 5 15
1 2 19
1 4 10
3 4 9

示例输出：
19 0 9 18 33 9 15', '{"gen": "n=random.randint(4,10)\\nedges={}\\nfor v in range(2,n+1):\\n    u=random.randint(1,v-1)\\n    edges[(u,v)]=random.randint(1,20)\\nfor _ in range(random.randint(0,n)):\\n    a,b=sorted(random.sample(range(1,n+1),2))\\n    if (a,b) not in edges:\\n        edges[(a,b)]=random.randint(1,20)\\ns=random.randint(1,n)\\nitems=list(edges.items())\\nrandom.shuffle(items)\\nprint(n,len(items),s)\\nfor (a,b),w in items:\\n    print(a,b,w)", "sol": "import heapq\\nd=sys.stdin.read().split()\\nn=int(d[0]); m=int(d[1]); s=int(d[2])\\nadj=[[] for _ in range(n+1)]\\nidx=3\\nfor _ in range(m):\\n    u=int(d[idx]); v=int(d[idx+1]); w=int(d[idx+2]); idx+=3\\n    adj[u].append((v,w)); adj[v].append((u,w))\\nINF=10**18\\ndist=[INF]*(n+1); dist[s]=0; pq=[(0,s)]\\nwhile pq:\\n    du,u=heapq.heappop(pq)\\n    if du>dist[u]:\\n        continue\\n    for v,w in adj[u]:\\n        if du+w<dist[v]:\\n            dist[v]=du+w\\n            heapq.heappush(pq,(dist[v],v))\\nprint(*dist[1:])"}', 3, 20, 2000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (95, '连通块数量', '题目描述：
给定一个 n 个节点、m 条边的无向图（节点编号 1 到 n，可能有重边），求图中有多少个连通块。

输入格式：
第一行两个整数 n、m（1 ≤ n ≤ 15，1 ≤ m ≤ 12）。
接下来 m 行，每行两个整数 u、v（1 ≤ u, v ≤ n，u ≠ v），表示 u 与 v 之间有一条边。

输出格式：
输出一个整数，表示连通块的数量。

示例输入：
11 3
10 5
5 1
5 8

示例输出：
8', '{"gen": "n=random.randint(5,15); m=random.randint(3,12)\\nprint(n,m)\\nfor _ in range(m):\\n    u,v=random.sample(range(1,n+1),2)\\n    print(u,v)", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); m=int(d[1]); p=list(range(n+1))\\ndef find(x):\\n    while p[x]!=x:\\n        p[x]=p[p[x]]; x=p[x]\\n    return x\\ncomp=n; idx=2\\nfor _ in range(m):\\n    a=int(d[idx]); b=int(d[idx+1]); idx+=2\\n    ra,rb=find(a),find(b)\\n    if ra!=rb:\\n        p[ra]=rb; comp-=1\\nprint(comp)"}', 3, 20, 2000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (96, '区间内素数个数', '题目描述：
给定两个正整数 L 和 R（L ≤ R），统计闭区间 [L, R] 内素数的个数。

输入格式：
一行两个整数 L、R（2 ≤ L ≤ R ≤ 200000）。

输出格式：
输出一个整数，表示区间内素数的个数。

示例输入：
101004 102048

示例输出：
99', '{"gen": "l=random.randint(2,150000)\\nr=l+random.randint(100,50000)\\nprint(l,r)", "sol": "L,R=map(int,sys.stdin.read().split())\\nsieve=bytearray([1])*(R+1)\\nsieve[0]=0; sieve[1]=0\\ni=2\\nwhile i*i<=R:\\n    if sieve[i]:\\n        for j in range(i*i,R+1,i):\\n            sieve[j]=0\\n    i+=1\\nprint(sum(sieve[L:R+1]))"}', 3, 20, 2000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (97, '网格路径数', '题目描述：
给定一个 m 行 n 列的网格，每个格子是空地 ''.'' 或障碍 ''#''。从左上角 (1,1) 出发，每次只能向右或向下移动一格，求到达右下角 (m,n) 的不同路径数量（对 1,000,000,007 取模）。保证起点和终点都是空地。

输入格式：
第一行两个整数 m、n（2 ≤ m, n ≤ 8）。
接下来 m 行，每行一个长度为 n 的只包含 ''.'' 和 ''#'' 的字符串。

输出格式：
输出一个整数，表示路径数对 1000000007 取模的结果。

示例输入：
5 2
..
#.
..
..
..

示例输出：
1', '{"gen": "m=random.randint(2,8); n=random.randint(2,8)\\ng=[[''.'' if random.random()>0.25 else ''#'' for _ in range(n)] for _ in range(m)]\\ng[0][0]=''.''; g[m-1][n-1]=''.''\\nprint(m,n)\\nfor row in g:\\n    print(''''.join(row))", "sol": "lines=sys.stdin.read().split()\\nm=int(lines[0]); n=int(lines[1])\\ng=[lines[2+i] for i in range(m)]\\nMOD=1000000007\\ndp=[0]*n; dp[0]=1\\nfor i in range(m):\\n    for j in range(n):\\n        if g[i][j]==''#'':\\n            dp[j]=0\\n        elif j>0:\\n            dp[j]=(dp[j]+dp[j-1])%MOD\\nprint(dp[n-1]%MOD)"}', 3, 20, 2000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (98, 'N皇后方案数', '题目描述：
将 n 个皇后放在 n×n 的棋盘上，使得任意两个皇后都不能互相攻击（不能在同一行、同一列或同一斜线上）。求共有多少种不同的摆放方案。

输入格式：
一个整数 n（1 ≤ n ≤ 9）。

输出格式：
输出一个整数，表示方案数。

示例输入：
7

示例输出：
40', '{"gen": "print(random.randint(1,9))", "sol": "n=int(sys.stdin.read())\\nres=[0]\\ncols=set(); d1=set(); d2=set()\\ndef dfs(r):\\n    if r==n:\\n        res[0]+=1\\n        return\\n    for c in range(n):\\n        if c in cols or r-c in d1 or r+c in d2:\\n            continue\\n        cols.add(c); d1.add(r-c); d2.add(r+c)\\n        dfs(r+1)\\n        cols.remove(c); d1.remove(r-c); d2.remove(r+c)\\ndfs(0)\\nprint(res[0])"}', 3, 20, 2000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (99, '接雨水', '题目描述：
给定 n 个非负整数表示宽度均为 1 的柱子的高度，计算按此排列的柱子在下雨之后能接住多少单位的雨水。

输入格式：
第一行一个整数 n（1 ≤ n ≤ 60）。
第二行 n 个整数，表示每根柱子的高度（0 ≤ 高度 ≤ 50），用空格分隔。

输出格式：
输出一个整数，表示能接住的雨水总量。

示例输入：
29
0 36 17 17 2 50 18 28 42 29 44 9 16 24 31 26 48 12 34 1 8 18 19 11 19 25 16 29 49

示例输出：
643', '{"gen": "n=random.randint(5,60)\\nprint(n)\\nprint(*[random.randint(0,50) for _ in range(n)])", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); h=list(map(int,d[1:1+n]))\\nl=0; r=n-1; lm=0; rm=0; ans=0\\nwhile l<r:\\n    if h[l]<h[r]:\\n        if h[l]>=lm:\\n            lm=h[l]\\n        else:\\n            ans+=lm-h[l]\\n        l+=1\\n    else:\\n        if h[r]>=rm:\\n            rm=h[r]\\n        else:\\n            ans+=rm-h[r]\\n        r-=1\\nprint(ans)"}', 3, 20, 2000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
INSERT INTO algorithm (question_no, title, question_text, question_answer, difficulty, testcase_count, time_limit, memory_limit, support_languages) VALUES (100, '股票买卖的最佳时机（最多k次交易）', '题目描述：
给定 n 天的股票价格 p[i] 和一个整数 k，你最多可以完成 k 笔交易（每次先买入后卖出，且同一时间最多持有一支股票，卖出后才能再次买入）。求能获得的最大利润。

输入格式：
第一行两个整数 n、k（2 ≤ n ≤ 30，1 ≤ k ≤ 3）。
第二行 n 个正整数，表示每天的价格（1 ≤ 价格 ≤ 50），用空格分隔。

输出格式：
输出一个整数，表示最大利润。

示例输入：
18 1
37 18 18 3 19 29 43 30 45 10 17 25 32 27 49 13 35 2

示例输出：
46', '{"gen": "n=random.randint(6,30); k=random.randint(1,3)\\nprint(n,k)\\nprint(*[random.randint(1,50) for _ in range(n)])", "sol": "d=sys.stdin.read().split()\\nn=int(d[0]); k=int(d[1]); p=list(map(int,d[2:2+n]))\\nNEG=-10**18\\nhold=[NEG]*(k+1)\\ncash=[0]*(k+1)\\nfor x in p:\\n    for t in range(k,0,-1):\\n        if cash[t-1]-x>hold[t]:\\n            hold[t]=cash[t-1]-x\\n        if hold[t]+x>cash[t]:\\n            cash[t]=hold[t]+x\\nprint(max(cash))"}', 3, 20, 2000, 256, 'C,C++,Java,C#,Python') ON DUPLICATE KEY UPDATE title=VALUES(title), question_text=VALUES(question_text), question_answer=VALUES(question_answer), difficulty=VALUES(difficulty), testcase_count=VALUES(testcase_count), time_limit=VALUES(time_limit), memory_limit=VALUES(memory_limit), support_languages=VALUES(support_languages);
