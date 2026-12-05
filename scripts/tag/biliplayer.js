'use strict';

/**
 * B 站视频播放器标签（从 Kira 主题迁移到站点级，换主题后仍可用）
 *
 * 用法：{% biliplayer BV1xxxxxxxxx %}
 *
 * 用一层 .biliplayer 包裹并走 CSS 自适应，
 * 避免原来写死的 width: 62em 在手机上撑出文章区域。
 */
hexo.extend.tag.register(
	'biliplayer',
	function (args) {
		const vid = args[0];
		const page = args[1] ? args[1] : 1;
		const danmaku = args[2] ? 1 : 0;

		const isBv = /([a-z]|[A-Z])/.test(vid);

		const src =
			'https://player.bilibili.com/player.html?' +
			(isBv ? 'bv' : 'a') +
			`id=${vid}&page=${page}&as_wide=1&high_quality=1&danmaku=${danmaku}`;

		return `<div class="biliplayer"><iframe src="${src}" allowfullscreen="allowfullscreen" scrolling="no" frameborder="0" sandbox="allow-top-navigation allow-same-origin allow-forms allow-scripts"></iframe></div>`;
	},
	{ ends: false }
);
