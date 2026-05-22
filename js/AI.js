/*! 一叶孤舟 | qq:28701884 | 欢迎交流 */

//人工智能初始化
(function() {
	
	var AI = function (map, depth, my, x, y ,arg){
		return init(map, depth, my, x, y ,arg);
	}
	var count=0, depth , arg;
	
	var init = function(map, _depth, my, x, y, _arg){
		depth = _depth;
		arg = _arg;
		var initTime = new Date().getTime();
		var results = getAlphaBeta(-999999 ,999999, depth, map, my, x, y);
		var runTime= new Date().getTime() - initTime;
		console.log('等级：'+arg.rank
					+'\r搜索分支：'+ count +'个'
					+'\r最佳着法：X'+results.x+' Y'+results.y
					+'\r最佳着法评估：'+results.value+'分'
					+'\r搜索用时：'+runTime+'毫秒'
		);
		return { x : results.x, y : results.y }
	}
	
	//A:当前棋手value/B:对手value/depth：层级
	var getAlphaBeta = function (A, B, _depth, map , my, x , y) {
		if (_depth == 0) {
			count ++;
			return {"value":evaluate(map, my, x, y)};
	　	}
	　	var moves = getMoves(map, x, y, my);
	　	// 按启发式评分排序走法，提升剪枝效率
	　	moves.sort(function(a, b) { return b.score - a.score; });
		for (var i=0; i < moves.length; i++) {
			var move= moves[i];
			var y=move.y;
			var x=move.x;
			map [y] [x] = my;
		　　var val = - getAlphaBeta(-B, -A, _depth - 1, map , -my, x , y).value; 
			map [y] [x] = 0;
		　　if (val >= B) { 
				return { "x":x, "y":y, "value":B }; 
			}
			if (val > A) {
		　　　　A = val;
				if ( depth == _depth ) var rootKey={ "x":x, "y":y, "value":A };
			}
	　	} 
		if ( depth == _depth ) {
			if (!rootKey){
				return false;
			}else{
				return rootKey;
			}
		}
		return { "x":x, "y":y, "value":val }; 
	}

	//取得棋盘上所有候选走法（带启发式评分）
	var getMoves = function (map, lastX, lastY, my){
		var pur = arg.pur;
		var moves = [];
		var minX = lastX - pur;
		if (minX < 0) minX = 0;
		var maxX = lastX + pur;
		if ( maxX > 14 ) maxX = 14;
		var minY = lastY - pur;
		if (minY < 0) minY = 0;
		var maxY = lastY + pur;
		if ( maxY > 14 ) maxY = 14;

		for (var i=minY; i<=maxY; i++){
			for (var n=minX; n<=maxX; n++){
				if (map[i][n] === 0) {
					// 禁手过滤（双方均适用）
					if (play.isForbiddenPlayer(my) && play.isForbiddenOn(n, i, map, my)) {
						continue;
					}
					// 启发式评分：对该位置快速打分用于排序
					var score = quickScore(map, n, i, my);
					moves.push({ x:n, y:i, score:score })
				}
			}
		}
		return moves;
	}

	// 快速启发式评分（用于走法排序，提升剪枝效率）
	var quickScore = function(map, x, y, my) {
		var s = 0;
		map[y][x] = my;
		s += dirScore(map, x, y, 1, 0, my);
		s += dirScore(map, x, y, 0, 1, my);
		s += dirScore(map, x, y, 1, 1, my);
		s += dirScore(map, x, y, 1, -1, my);
		map[y][x] = 0;
		// 也考虑对手在此处的得分（防守价值）
		map[y][x] = -my;
		s += dirScore(map, x, y, 1, 0, -my) * 0.9;
		s += dirScore(map, x, y, 0, 1, -my) * 0.9;
		s += dirScore(map, x, y, 1, 1, -my) * 0.9;
		s += dirScore(map, x, y, 1, -1, -my) * 0.9;
		map[y][x] = 0;
		return s;
	}

	// 单方向快速评分
	var dirScore = function(map, x, y, dx, dy, my) {
		var count = 1;
		var block = 0;
		var empty1 = 0, empty2 = 0;
		// 正方向
		for (var i = 1; i <= 4; i++) {
			var nx = x + dx * i, ny = y + dy * i;
			if (nx < 0 || nx > 14 || ny < 0 || ny > 14) { block++; break; }
			if (map[ny][nx] === my) { count++; }
			else if (map[ny][nx] === 0) { empty1++; break; }
			else { block++; break; }
		}
		// 反方向
		for (var i = 1; i <= 4; i++) {
			var nx = x - dx * i, ny = y - dy * i;
			if (nx < 0 || nx > 14 || ny < 0 || ny > 14) { block++; break; }
			if (map[ny][nx] === my) { count++; }
			else if (map[ny][nx] === 0) { empty2++; break; }
			else { block++; break; }
		}
		return shapeScore(count, block, empty1 + empty2);
	}

	// 棋型快速评分表
	var shapeScore = function(count, block, empty) {
		if (count >= 5) return 100000;
		if (block === 2) return 0; // 两端都堵死
		switch(count) {
			case 4:
				if (block === 0) return 10000; // 活四
				return 1000; // 冲四
			case 3:
				if (block === 0) return 1000; // 活三
				return 100; // 眠三
			case 2:
				if (block === 0) return 100; // 活二
				return 10; // 眠二
			case 1:
				if (block === 0) return 10; // 活一
				return 1; // 眠一
		}
		return 0;
	}

	// ===== 专业评估函数 =====

	// 局面评估：己方得分 + 对方得分（对方取负）
	var evaluate = function ( map, my, x, y ){
		var myVal = evaluateBoard(map, my);
		var opVal = evaluateBoard(map, -my);
		return myVal - opVal * 1.1; // 防守权重略高，防止AI忽视防守
	}

	// 评估整个棋盘上某方的总得分
	var evaluateBoard = function(map, my) {
		var totalScore = 0;
		// 遍历棋盘上4个方向的所有线段
		var dirs = [[1,0],[0,1],[1,1],[1,-1]];
		// 已处理的线段，避免重复
		for (var d = 0; d < 4; d++) {
			var dx = dirs[d][0], dy = dirs[d][1];
			// 获取该方向所有有效线段的起点
			var starts = getLineStarts(dx, dy);
			for (var s = 0; s < starts.length; s++) {
				var sx = starts[s][0], sy = starts[s][1];
				var line = '';
				var nx = sx, ny = sy;
				while (nx >= 0 && nx <= 14 && ny >= 0 && ny <= 14) {
					if (map[ny][nx] === my) line += 'o';
					else if (map[ny][nx] === 0) line += '_';
					else line += 'x';
					nx += dx;
					ny += dy;
				}
				// 评估该线段
				totalScore += evaluateLine(line);
			}
		}
		return totalScore;
	}

	// 获取某方向所有线段的起点
	var getLineStarts = function(dx, dy) {
		var starts = [];
		if (dx === 1 && dy === 0) {
			// 横向：每行一个起点
			for (var y = 0; y < 15; y++) starts.push([0, y]);
		} else if (dx === 0 && dy === 1) {
			// 纵向：每列一个起点
			for (var x = 0; x < 15; x++) starts.push([x, 0]);
		} else if (dx === 1 && dy === 1) {
			// 左上到右下对角线
			for (var x = 0; x < 15; x++) starts.push([x, 0]);
			for (var y = 1; y < 15; y++) starts.push([0, y]);
		} else if (dx === 1 && dy === -1) {
			// 左下到右上对角线
			for (var x = 0; x < 15; x++) starts.push([x, 14]);
			for (var y = 0; y < 14; y++) starts.push([0, y]);
		}
		return starts;
	}

	// 专业棋型评分表
	// 线字符串: o=己方, _=空, x=对方/边界
	var SCORES = {
		FIVE:       100000,   // 连五
		LIVE_FOUR:  10000,    // 活四 _oooo_
		RUSH_FOUR:  1000,     // 冲四（含跳四）
		LIVE_THREE: 1000,     // 活三
		SLEEP_THREE:100,      // 眠三
		LIVE_TWO:   100,      // 活二
		SLEEP_TWO:  10,       // 眠二
		LIVE_ONE:   10,       // 活一
		SLEEP_ONE:  1         // 眠一
	};

	// 评估单条线上的棋型得分
	var evaluateLine = function(line) {
		var score = 0;

		// 连五
		var m;
		var r5 = /o{5}/g;
		while ((m = r5.exec(line)) !== null) { score += SCORES.FIVE; }

		// 活四 _oooo_
		var rLF = /_oooo_/g;
		while ((m = rLF.exec(line)) !== null) { score += SCORES.LIVE_FOUR; }

		// 冲四（连四一端被堵）
		var rRF1 = /xoooo_/g;
		while ((m = rRF1.exec(line)) !== null) { score += SCORES.RUSH_FOUR; }
		var rRF2 = /_oooox/g;
		while ((m = rRF2.exec(line)) !== null) { score += SCORES.RUSH_FOUR; }
		// 跳冲四 ooo_o, o_ooo, oo_oo
		var rRF3 = /ooo_o/g;
		while ((m = rRF3.exec(line)) !== null) { score += SCORES.RUSH_FOUR; }
		var rRF4 = /o_ooo/g;
		while ((m = rRF4.exec(line)) !== null) { score += SCORES.RUSH_FOUR; }
		var rRF5 = /oo_oo/g;
		while ((m = rRF5.exec(line)) !== null) { score += SCORES.RUSH_FOUR; }

		// 活三（连活三 + 跳活三）
		// _ooo__ 或 __ooo_（连活三，至少一端有两空确保能成活四）
		var rLT1 = /_ooo__/g;
		while ((m = rLT1.exec(line)) !== null) { score += SCORES.LIVE_THREE; }
		var rLT2 = /__ooo_/g;
		while ((m = rLT2.exec(line)) !== null) { score += SCORES.LIVE_THREE; }
		// 跳活三 _oo_o_ 或 _o_oo_
		var rLT3 = /_oo_o_/g;
		while ((m = rLT3.exec(line)) !== null) { score += SCORES.LIVE_THREE; }
		var rLT4 = /_o_oo_/g;
		while ((m = rLT4.exec(line)) !== null) { score += SCORES.LIVE_THREE; }

		// 眠三（一端被堵，或两端都只有一格空间）
		var rST1 = /xooo__/g;
		while ((m = rST1.exec(line)) !== null) { score += SCORES.SLEEP_THREE; }
		var rST2 = /__ooox/g;
		while ((m = rST2.exec(line)) !== null) { score += SCORES.SLEEP_THREE; }
		var rST3 = /xoo_o_/g;
		while ((m = rST3.exec(line)) !== null) { score += SCORES.SLEEP_THREE; }
		var rST4 = /_o_oox/g;
		while ((m = rST4.exec(line)) !== null) { score += SCORES.SLEEP_THREE; }
		var rST5 = /xo_oo_/g;
		while ((m = rST5.exec(line)) !== null) { score += SCORES.SLEEP_THREE; }
		var rST6 = /_oo_ox/g;
		while ((m = rST6.exec(line)) !== null) { score += SCORES.SLEEP_THREE; }
		var rST7 = /_ooo_/g;
		while ((m = rST7.exec(line)) !== null) {
			// 排除已被活三匹配的（前后有额外空位的情况）
			var idx = m.index;
			var after = idx + 5;
			if (idx > 0 && line[idx-1] === '_') continue;       // __ooo_ already matched
			if (after < line.length && line[after] === '_') continue; // _ooo__ already matched
			score += SCORES.SLEEP_THREE;
		}

		// 活二
		var rLT5 = /__oo__/g;
		while ((m = rLT5.exec(line)) !== null) { score += SCORES.LIVE_TWO; }
		var rLT6 = /_o_o_/g;
		while ((m = rLT6.exec(line)) !== null) { score += SCORES.LIVE_TWO; }
		var rLT7 = /_oo__/g;
		while ((m = rLT7.exec(line)) !== null) {
			var idx = m.index;
			if (idx > 0 && line[idx-1] === '_') continue; // __oo__ already matched
			score += SCORES.LIVE_TWO;
		}
		var rLT8 = /__oo_/g;
		while ((m = rLT8.exec(line)) !== null) {
			var after = m.index + 4;
			if (after < line.length && line[after] === '_') continue; // __oo__ already matched
			score += SCORES.LIVE_TWO;
		}

		// 眠二
		var rST8 = /xoo__/g;
		while ((m = rST8.exec(line)) !== null) { score += SCORES.SLEEP_TWO; }
		var rST9 = /__oox/g;
		while ((m = rST9.exec(line)) !== null) { score += SCORES.SLEEP_TWO; }
		var rST10 = /xo_o_/g;
		while ((m = rST10.exec(line)) !== null) { score += SCORES.SLEEP_TWO; }
		var rST11 = /_o_ox/g;
		while ((m = rST11.exec(line)) !== null) { score += SCORES.SLEEP_TWO; }

		// 活一 / 眠一
		var rLO = /_o_/g;
		while ((m = rLO.exec(line)) !== null) { score += SCORES.LIVE_ONE; }
		var rSO1 = /xo_/g;
		while ((m = rSO1.exec(line)) !== null) { score += SCORES.SLEEP_ONE; }
		var rSO2 = /_ox/g;
		while ((m = rSO2.exec(line)) !== null) { score += SCORES.SLEEP_ONE; }

		return score;
	}

	window.AI = AI;
})();
