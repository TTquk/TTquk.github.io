#!/usr/bin/env node
'use strict';

/**
 * IndexNow 提交脚本
 *
 * 用法（先构建，再提交）：
 *   npm run build
 *   npm run indexnow
 *
 * 原理：
 *   1. 站点根目录放一个密钥文件 <KEY>.txt，内容就是 KEY 本身（已在 source/ 下）
 *   2. 把 sitemap.xml 里的 URL 批量 POST 给 api.indexnow.org
 *   3. Bing / Yandex / Seznam / Naver 等会自动读取，几分钟内开始抓取
 *
 * 不消耗 Netlify 构建额度（纯本地脚本）。
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SITEMAP = path.join(ROOT, 'public', 'sitemap.xml');

// 密钥文件写在 source 根目录，构建后会出现在站点根路径
const KEY = '01a26d6959377c8b8972d6f6b464f248';
const KEY_FILE = `${KEY}.txt`;

const ENDPOINT = 'https://api.indexnow.org/indexnow';

function readUrls() {
  if (!fs.existsSync(SITEMAP)) {
    throw new Error(`找不到 ${SITEMAP}，请先执行 npm run build`);
  }
  const xml = fs.readFileSync(SITEMAP, 'utf8');
  const urls = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/g)].map((m) => m[1]);
  return [...new Set(urls)];
}

async function main() {
  const urls = readUrls();
  if (!urls.length) throw new Error('sitemap.xml 里没有可用 URL');

  const host = new URL(urls[0]).host;
  const keyLocation = `https://${host}/${KEY_FILE}`;

  const body = { host, key: KEY, keyLocation, urlList: urls };

  console.log(`[indexnow] 目标站点：https://${host}`);
  console.log(`[indexnow] 密钥文件：${keyLocation}`);
  console.log(`[indexnow] 提交 URL：${urls.length} 条`);

  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify(body)
  });

  // 官方约定：200/202 = 成功（202 表示已接收，稍后处理）
  if (res.status === 200 || res.status === 202) {
    console.log(`[indexnow] 提交成功（HTTP ${res.status}）`);
    return;
  }

  const text = await res.text().catch(() => '');
  throw new Error(`提交失败：HTTP ${res.status} ${text.slice(0, 200)}`);
}

main().catch((err) => {
  console.error('[indexnow] ' + err.message);
  process.exit(1);
});
