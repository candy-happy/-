/*! 一叶孤舟 | qq:28701884 | 欢迎交流 */

var play = play||{};

play.init = function (){
	
	play.my				=	1;				//玩家方
		
	play.nowManKey		=	false;			//现在要操作的棋子
	play.pace 			=	[];				//记录每一步
	play.isPlay 		=	true ;			//是否能走棋
	play.bylaw 			= 	com.bylaw;
	play.show 			= 	com.show;
	play.showPane 		= 	com.showPane;
	play.isOffensive	=	true;					//是否先手
	play.depth			=	play.depth || 2;		//搜索深度
	play.random			=	play.random || 2;		//评估的时候随机值大小	
	play.isOffense		=	play.isOffense || true; //玩家先手还是后手
	play.regretCount	=	3;
	
	play.isFoul			=	false;	//是否犯规
	
	com.pane.isShow		=	false;			//隐藏方块
	com.childList.length		=	2		//删掉所有棋子显示
	
	
	//初始化棋盘
	play.map 			=	(function(){
								var arr=[]
									for (var i=0; i<15; i++){
										arr[i]=[];
										for (var n=0; n<15; n++){
											arr[i][n]=0
									}
								}
								return arr;
							})();
	
	play.show();
	//绑定点击事件
	com.canvas.addEventListener("click",play.clickCanvas)	
	
	com.get("regretBtn").innerHTML = "悔   棋("+play.regretCount+")";
	com.get("regretBtn").style.opacity = 1;
}

//悔棋
play.regret = function (){
	if (!play.regretCount || play.pace.length <=2 || !play.isPlay) return false;
	var pace = play.pace.pop();
	com.childList.pop();
	play.map[pace[1]][pace[0]] = 0;
	pace = play.pace.pop();
	com.childList.pop();
	play.map[pace[1]][pace[0]] = 0;
	
	pace = play.pace[play.pace.length-1]
	com.showPane (pace[0] , pace[1])

	com.show();
	play.regretCount --;
	if (play.regretCount === 0){
		com.get("regretBtn").style.opacity = 0.5;
	}
	com.get("regretBtn").innerHTML = "悔   棋("+play.regretCount+")";
}

//点击着点
play.clickPoint = function (x,y){
	play.map[y][x] = play.my;  //地图上加入该棋子
	play.pace.push([x,y])		//棋谱上加入
	
	var h = (play.my == -1 && !play.isOffense || play.my == 1 && play.isOffense)
	
	var man = new com.class.Man(x,y,play.my, h)
	com.childList.push(man)
	com.show();
	
	//检测4个方向是否五子连珠
	if (play.isWin(x,y)) { 
		play.showWin (play.my)
		return false;
	}
	return true;
}

//点击棋盘事件
play.clickCanvas = function (e){
	if (!play.isPlay) return false;
	var point = play.getClickPoint(e);
	var x = point.x;
	var y = point.y;
	
	if (play.map[y][x]) return false; // 位置已有棋子
	
	// 黑子第一步必须下在天元位置(7,7)
	if (play.isBlackPlayer(play.my) && play.pace.length === 0) {
		if (x !== 7 || y !== 7) {
			alert("黑子第一步必须下在天元位置！");
			return false;
		}
	}
	
	// 禁手检测（双方均适用）
	if (play.isForbiddenPlayer(play.my) && play.isForbidden(x, y)) {
		var side = play.isBlackPlayer(play.my) ? "黑子" : "白子";
		alert("禁手！" + side + "不能在此位置落子（三三/四四/长连禁手）");
		return false;
	}
	
	com.get("clickAudio").play();
	var cp = play.clickPoint(x, y);
	if (cp) {
		setTimeout(function(){ play.AIPlay( x, y ) }, 100);	
	}
}

//Ai自动走棋
play.AIPlay = function (x, y, pace){
	play.isPlay = false;
	play.my = -1 ;
	var pace=pace || AI( play.map, play.depth, play.my, x, y , play.arg)
	if (!pace) {
		// AI无合法走法（禁手导致无子可下），玩家赢
		play.showWin(play.isOffense ? 1 : -1);
		return;
	}
	com.showPane (pace.x , pace.y)
	setTimeout(function(){ 
		com.get("selectAudio").play();
		var cp = play.clickPoint (pace.x,pace.y)
		if (cp){
			play.isPlay = true;
			play.my = 1 ;
		}
	
	
	}, play.arg.timer);	
	
}

//获得点击的着点
play.getClickPoint = function (e){
	var domXY = play.getDomXY(com.canvas);
	var x=Math.round((e.pageX-domXY.x-com.pointStartX-30)/com.spaceX)
	var y=Math.round((e.pageY-domXY.y-com.pointStartY-30)/com.spaceY)
	if (x > 14) x = 14;
	if (y > 14) y = 14;
	if (x < 0) x = 0;
	if (y < 0 ) y = 0;
	return {"x":x,"y":y}
}

//获取元素距离页面左侧的距离
play.getDomXY = function (dom){
	var left = dom.offsetLeft;
	var top = dom.offsetTop;
	var current = dom.offsetParent;
	while (current !== null){
		left += current.offsetLeft;
		top += current.offsetTop;
		current = current.offsetParent;
	}
	return {x:left,y:top};
}

//检测4个方向是否五子连珠
play.isWin = function (x,y){
	
	var map = play.map;
	var m = 0 ; //最大连珠
	
	//横方向
	var arr = map[y];
	if ( win(arr,m) ) return true;
	
	//纵方向
	var arr = [];
	for (var i=0; i<map.length; i++){
		arr.push( map[i][x] );
	}
	if ( win(arr,m) ) return true;
	
	//撇方向
	var arr = [];
	for (var i=0; i<map.length; i++){
		var val = map[i][x+(y-i)];
		if (val !== undefined) arr.push(val);
	}
	if ( win(arr,m) ) return true;
	
	//捺方向
	var arr = [];
	for (var i=0; i<map.length; i++){
		var val = map[i][x-(y-i)];
		if (val !== undefined) arr.push(val);
	}
	if ( win(arr,m) ) return true;
	
	return false;
		
	function win (arr,m){
		var n = 0;
		for (var i=0, len = arr.length; i < len; i++){
			if (arr[i] === play.my) {
				n++
				if ( n == 5) return true;
			}else{
				n=0;
			}
		}
		return false;
	}
}

play.showWin = function (my){
	play.isPlay = false;
	
	setTimeout(function(){ 
		if (my===1){
			alert("恭喜你，你赢了！"); 
		}else{
			alert("很遗憾，你输了！");
		}
		//com.get("menuInit").style.display = "block";
		//com.get("bnBox").style.display = "none";
	}, 300);
	
}

// ===== 禁手检测系统 =====

// 判断某方是否为黑子(先手方)
play.isBlackPlayer = function(my) {
	return (my === 1 && play.isOffense) || (my === -1 && !play.isOffense);
};

// 判断某方是否受禁手约束（双方都受约束）
play.isForbiddenPlayer = function(my) {
	return true; // 双方都受禁手约束
};

// 在指定棋盘上检测五连
play.isWinOn = function(x, y, map, my) {
	// 横方向
	if (winLine(map[y])) return true;
	// 纵方向
	var col = [];
	for (var i = 0; i < 15; i++) col.push(map[i][x]);
	if (winLine(col)) return true;
	// 撇方向
	var arr = [];
	for (var i = 0; i < 15; i++) {
		var v = map[i][x+(y-i)];
		if (v !== undefined) arr.push(v);
	}
	if (winLine(arr)) return true;
	// 捺方向
	var arr = [];
	for (var i = 0; i < 15; i++) {
		var v = map[i][x-(y-i)];
		if (v !== undefined) arr.push(v);
	}
	if (winLine(arr)) return true;
	return false;
	
	function winLine(arr) {
		var n = 0;
		for (var i = 0; i < arr.length; i++) {
			if (arr[i] === my) { n++; if (n === 5) return true; }
			else n = 0;
		}
		return false;
	}
};

// 禁手检测（当前玩家）
play.isForbidden = function(x, y) {
	return play.isForbiddenOn(x, y, play.map, play.my);
};

// 禁手检测（通用，可用于AI搜索）
play.isForbiddenOn = function(x, y, map, my) {
	if (!play.isForbiddenPlayer(my)) return false;
	
	map[y][x] = my;
	
	// 成五不算禁手
	if (play.isWinOn(x, y, map, my)) {
		map[y][x] = 0;
		return false;
	}
	
	var liveThrees = 0, fours = 0, hasOverline = false;
	var dirs = [[1,0], [0,1], [1,1], [1,-1]];
	
	for (var d = 0; d < dirs.length; d++) {
		var info = play.analyzeForbiddenDir(x, y, dirs[d][0], dirs[d][1], map, my);
		if (info.overline) hasOverline = true;
		liveThrees += info.liveThree;
		fours += info.four;
	}
	
	map[y][x] = 0;
	
	return hasOverline || liveThrees >= 2 || fours >= 2;
};

// 分析某方向的禁手模式
// 线字符串编码: o=己方, _=空, x=对方/边界
play.analyzeForbiddenDir = function(x, y, dx, dy, map, my) {
	var result = { liveThree: 0, four: 0, overline: 0 };
	
	// 提取方向线字符串（以x,y为中心，左右各5格）
	var line = '';
	for (var i = -5; i <= 5; i++) {
		var nx = x + dx * i, ny = y + dy * i;
		if (nx < 0 || nx > 14 || ny < 0 || ny > 14) line += 'x';
		else if (map[ny][nx] === my) line += 'o';
		else if (map[ny][nx] === 0) line += '_';
		else line += 'x';
	}
	var C = 5; // 中心位置索引（对应(x,y)）
	
	// 长连禁手 (6个以上连续o)
	if (matchCenter(line, /o{6}/, C)) { result.overline = 1; return result; }
	
	// 五连（不算禁手）
	if (matchCenter(line, /o{5}/, C)) return result;
	
	// === 四检测 ===
	// 活四: _oooo_
	if (matchCenter(line, /_oooo_/, C)) { result.four = 1; return result; }
	// 冲四（连四一端开放）
	if (matchCenter(line, /[^_]oooo_/, C)) { result.four = 1; return result; }
	if (matchCenter(line, /_oooo[^_]/, C)) { result.four = 1; return result; }
	// 跳四: ooo_o, o_ooo, oo_oo
	if (matchCenter(line, /ooo_o/, C)) { result.four = 1; return result; }
	if (matchCenter(line, /o_ooo/, C)) { result.four = 1; return result; }
	if (matchCenter(line, /oo_oo/, C)) { result.four = 1; return result; }
	
	// === 活三检测 ===
	// 连活三: _ooo_ 且至少一端有额外空位可形成活四
	if (matchCenter(line, /_ooo__/, C) || matchCenter(line, /__ooo_/, C)) {
		result.liveThree = 1;
		return result;
	}
	// 跳活三: _oo_o_ 或 _o_oo_
	if (matchCenter(line, /_oo_o_/, C)) { result.liveThree = 1; return result; }
	if (matchCenter(line, /_o_oo_/, C)) { result.liveThree = 1; return result; }
	
	return result;
};

// 正则匹配并检查是否包含中心位置
function matchCenter(str, regex, center) {
	var r = new RegExp(regex.source, 'g');
	var m;
	while ((m = r.exec(str)) !== null) {
		if (m[0].length === 0) break;
		if (m.index <= center && m.index + m[0].length > center) return true;
	}
	return false;
}