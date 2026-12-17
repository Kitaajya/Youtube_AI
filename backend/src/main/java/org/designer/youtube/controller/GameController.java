package org.designer.youtube.controller;

import lombok.RequiredArgsConstructor;
import org.designer.youtube.common.Result;
import org.designer.youtube.service.GameService;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/game")
@RequiredArgsConstructor
public class GameController {
    private final GameService gameService;

    // 已上架游戏列表
    @GetMapping("/select")
    public Result<List<Map<String, Object>>> select() {
        return gameService.selectPublicGames();
    }

    // 单个游戏详情
    @GetMapping("/info")
    public Result<Map<String, Object>> info(@RequestParam Long gameId) {
        return gameService.selectById(gameId);
    }
}
