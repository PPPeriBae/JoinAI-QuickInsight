#!/usr/bin/env python3
"""
AI接口并发测试脚本
测试ask-ai接口在单路调用和10路并发调用下的性能表现
"""

import asyncio
import aiohttp
import time
import json
import statistics
from typing import List, Dict, Any
from dataclasses import dataclass
from datetime import datetime

@dataclass
class TestResult:
    """测试结果数据类"""
    success: bool
    response_time: float
    response_size: int
    error_message: str = ""
    # 流式响应特有的指标
    first_chunk_time: float = 0  # 首个数据块到达时间 (TTFB)
    last_chunk_time: float = 0   # 最后数据块到达时间
    total_chunks: int = 0        # 总数据块数量
    streaming_duration: float = 0 # 流式传输持续时间
    words_per_second: float = 0   # 流式传输速度 (字符/秒)
    
@dataclass
class TestSummary:
    """测试汇总数据类"""
    total_requests: int
    successful_requests: int
    failed_requests: int
    total_time: float
    avg_response_time: float
    min_response_time: float
    max_response_time: float
    success_rate: float
    total_response_size: int
    # 流式响应统计
    avg_first_chunk_time: float = 0  # 平均首字节时间
    avg_streaming_duration: float = 0 # 平均流式传输持续时间
    avg_words_per_second: float = 0   # 平均传输速度
    total_chunks: int = 0             # 总数据块数量

class ConcurrentTester:
    """并发测试器"""
    
    def __init__(self, base_url: str = "http://localhost:8000"):
        self.base_url = base_url
        self.ask_ai_url = f"{base_url}/agentV2/general-agent/vibe-coding/backend/api/ai/ask-ai"
        
    async def single_request(self, session: aiohttp.ClientSession, request_data: Dict[str, Any]) -> TestResult:
        """发送单个请求 - 优化流式响应处理"""
        start_time = time.time()
        first_chunk_time = 0
        last_chunk_time = 0
        total_chunks = 0
        total_content_chars = 0
        
        try:
            async with session.post(
                self.ask_ai_url,
                json=request_data,
                headers={"Content-Type": "application/json"},
                timeout=aiohttp.ClientTimeout(total=120)  # 2分钟超时
            ) as response:
                
                response_size = 0
                
                if response.headers.get('content-type', '').startswith('text/event-stream'):
                    # 流式响应处理 - 专门针对SSE流优化
                    print(f"🌊 开始接收流式响应 (请求ID: {id(request_data)})")
                    
                    async for line in response.content:
                        current_time = time.time()
                        line_str = line.decode('utf-8').strip()
                        
                        if line_str.startswith('data: '):
                            data_str = line_str[6:]  # 移除 'data: ' 前缀
                            try:
                                data = json.loads(data_str)
                                
                                # 记录首个数据块时间
                                if total_chunks == 0:
                                    first_chunk_time = current_time - start_time
                                    print(f"⚡ 首个数据块到达: {first_chunk_time:.3f}s (请求ID: {id(request_data)})")
                                
                                total_chunks += 1
                                response_size += len(line_str)
                                
                                # 统计内容字符数
                                if 'content' in data and data['content']:
                                    total_content_chars += len(data['content'])
                                
                                last_chunk_time = current_time - start_time
                                
                                # 检查是否完成
                                if data.get('done'):
                                    print(f"✅ 流式响应完成: {total_chunks} 个数据块, {total_content_chars} 字符 (请求ID: {id(request_data)})")
                                    break
                                    
                                # 检查是否有错误
                                if 'error' in data:
                                    return TestResult(
                                        success=False,
                                        response_time=time.time() - start_time,
                                        response_size=response_size,
                                        error_message=data['error'],
                                        first_chunk_time=first_chunk_time,
                                        total_chunks=total_chunks
                                    )
                            except json.JSONDecodeError:
                                continue
                else:
                    # 普通响应处理
                    response_text = await response.text()
                    response_size = len(response_text)
                    total_content_chars = len(response_text)
                    total_chunks = 1
                    first_chunk_time = time.time() - start_time
                    last_chunk_time = first_chunk_time
                
                response_time = time.time() - start_time
                streaming_duration = last_chunk_time - first_chunk_time if first_chunk_time > 0 else 0
                words_per_second = total_content_chars / streaming_duration if streaming_duration > 0 else 0
                
                if response.status == 200:
                    return TestResult(
                        success=True,
                        response_time=response_time,
                        response_size=response_size,
                        first_chunk_time=first_chunk_time,
                        last_chunk_time=last_chunk_time,
                        total_chunks=total_chunks,
                        streaming_duration=streaming_duration,
                        words_per_second=words_per_second
                    )
                else:
                    return TestResult(
                        success=False,
                        response_time=response_time,
                        response_size=response_size,
                        error_message=f"HTTP {response.status}: {await response.text()}",
                        first_chunk_time=first_chunk_time,
                        total_chunks=total_chunks
                    )
                    
        except asyncio.TimeoutError:
            return TestResult(
                success=False,
                response_time=time.time() - start_time,
                response_size=0,
                error_message="请求超时"
            )
        except Exception as e:
            return TestResult(
                success=False,
                response_time=time.time() - start_time,
                response_size=0,
                error_message=str(e)
            )
    
    def create_test_request(self, test_id: int) -> Dict[str, Any]:
        """创建测试请求数据"""
        return {
            "prompt": f"请创建一个简单的HTML页面，显示'测试 {test_id}'，包含一个按钮和一些基本样式。",
            "html": "",
            "mode": "UI",
            "model": "DeepSeek-V3"
        }
    
    async def run_concurrent_test(self, concurrent_count: int) -> TestSummary:
        """运行并发测试"""
        print(f"\n🚀 开始 {concurrent_count} 路并发测试...")
        
        start_time = time.time()
        results: List[TestResult] = []
        
        # 创建连接器，配置连接池
        connector = aiohttp.TCPConnector(
            limit=concurrent_count + 5,  # 总连接数限制
            limit_per_host=concurrent_count + 5,  # 每个主机的连接数限制
            keepalive_timeout=30,
            enable_cleanup_closed=True
        )
        
        async with aiohttp.ClientSession(connector=connector) as session:
            # 创建并发任务
            tasks = []
            for i in range(concurrent_count):
                request_data = self.create_test_request(i + 1)
                task = self.single_request(session, request_data)
                tasks.append(task)
            
            # 等待所有任务完成
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            # 处理异常结果
            processed_results = []
            for i, result in enumerate(results):
                if isinstance(result, Exception):
                    processed_results.append(TestResult(
                        success=False,
                        response_time=0,
                        response_size=0,
                        error_message=str(result)
                    ))
                else:
                    processed_results.append(result)
            
            results = processed_results
        
        total_time = time.time() - start_time
        
        # 统计结果 - 包含流式响应特有指标
        successful_results = [r for r in results if r.success]
        failed_results = [r for r in results if not r.success]
        
        response_times = [r.response_time for r in successful_results]
        first_chunk_times = [r.first_chunk_time for r in successful_results if r.first_chunk_time > 0]
        streaming_durations = [r.streaming_duration for r in successful_results if r.streaming_duration > 0]
        words_per_seconds = [r.words_per_second for r in successful_results if r.words_per_second > 0]
        total_chunks = sum(r.total_chunks for r in successful_results)
        total_response_size = sum(r.response_size for r in results)
        
        return TestSummary(
            total_requests=len(results),
            successful_requests=len(successful_results),
            failed_requests=len(failed_results),
            total_time=total_time,
            avg_response_time=statistics.mean(response_times) if response_times else 0,
            min_response_time=min(response_times) if response_times else 0,
            max_response_time=max(response_times) if response_times else 0,
            success_rate=(len(successful_results) / len(results)) * 100,
            total_response_size=total_response_size,
            # 流式响应统计
            avg_first_chunk_time=statistics.mean(first_chunk_times) if first_chunk_times else 0,
            avg_streaming_duration=statistics.mean(streaming_durations) if streaming_durations else 0,
            avg_words_per_second=statistics.mean(words_per_seconds) if words_per_seconds else 0,
            total_chunks=total_chunks
        )
    
    def print_summary(self, summary: TestSummary, test_name: str):
        """打印测试结果摘要 - 包含流式响应指标"""
        print(f"\n📊 {test_name} 测试结果:")
        print("=" * 60)
        print(f"总请求数:       {summary.total_requests}")
        print(f"成功请求数:     {summary.successful_requests}")
        print(f"失败请求数:     {summary.failed_requests}")
        print(f"成功率:         {summary.success_rate:.1f}%")
        print(f"总耗时:         {summary.total_time:.2f} 秒")
        
        if summary.successful_requests > 0:
            print(f"平均响应时间:   {summary.avg_response_time:.2f} 秒")
            print(f"最小响应时间:   {summary.min_response_time:.2f} 秒")
            print(f"最大响应时间:   {summary.max_response_time:.2f} 秒")
            
            # 流式响应特有指标
            print("\n🌊 流式响应指标:")
            print(f"平均首字节时间: {summary.avg_first_chunk_time:.3f} 秒 (TTFB)")
            print(f"平均流传输时间: {summary.avg_streaming_duration:.2f} 秒")
            print(f"平均传输速度:   {summary.avg_words_per_second:.0f} 字符/秒")
            print(f"总数据块数量:   {summary.total_chunks}")
        
        print(f"总响应大小:     {summary.total_response_size} 字节")
        print("=" * 60)
    
    def print_errors(self, results: List[TestResult], test_name: str):
        """打印错误信息"""
        failed_results = [r for r in results if not r.success and r.error_message]
        if failed_results:
            print(f"\n❌ {test_name} 错误详情:")
            for i, result in enumerate(failed_results[:5]):  # 只显示前5个错误
                print(f"  {i+1}. {result.error_message}")
            if len(failed_results) > 5:
                print(f"  ... 还有 {len(failed_results) - 5} 个错误")

async def main():
    """主测试函数"""
    print("🧪 AI接口并发性能测试")
    print("=" * 60)
    
    # 检查服务是否可用
    tester = ConcurrentTester()
    
    try:
        async with aiohttp.ClientSession() as session:
            async with session.get(f"{tester.base_url}/health") as response:
                if response.status != 200:
                    print(f"❌ 服务不可用: {response.status}")
                    return
                print("✅ 服务连接正常")
    except Exception as e:
        print(f"❌ 无法连接到服务: {e}")
        print("请确保后端服务正在运行在 http://localhost:8000")
        return
    
    # 1. 单路调用测试
    print("\n1️⃣ 单路调用测试")
    single_summary = await tester.run_concurrent_test(1)
    tester.print_summary(single_summary, "单路调用")
    
    # 等待一下再进行并发测试
    print("\n⏳ 等待 3 秒后开始并发测试...")
    await asyncio.sleep(3)
    
    # 2. 10路并发测试
    print("\n2️⃣ 10路并发测试")
    concurrent_summary = await tester.run_concurrent_test(10)
    tester.print_summary(concurrent_summary, "10路并发")
    
    # 3. 性能对比分析
    print("\n📈 流式接口性能对比分析:")
    print("=" * 60)
    
    if single_summary.successful_requests > 0 and concurrent_summary.successful_requests > 0:
        # 吞吐量对比
        single_throughput = single_summary.successful_requests / single_summary.total_time
        concurrent_throughput = concurrent_summary.successful_requests / concurrent_summary.total_time
        throughput_improvement = (concurrent_throughput / single_throughput - 1) * 100
        
        print(f"单路吞吐量:     {single_throughput:.2f} 请求/秒")
        print(f"并发吞吐量:     {concurrent_throughput:.2f} 请求/秒")
        print(f"吞吐量提升:     {throughput_improvement:+.1f}%")
        
        # 响应时间对比
        response_time_change = (concurrent_summary.avg_response_time / single_summary.avg_response_time - 1) * 100
        print(f"单路响应时间:   {single_summary.avg_response_time:.2f} 秒")
        print(f"并发响应时间:   {concurrent_summary.avg_response_time:.2f} 秒")
        print(f"响应时间变化:   {response_time_change:+.1f}%")
        
        # 流式响应特有的对比
        print(f"\n🌊 流式响应性能对比:")
        ttfb_change = (concurrent_summary.avg_first_chunk_time / single_summary.avg_first_chunk_time - 1) * 100 if single_summary.avg_first_chunk_time > 0 else 0
        speed_change = (concurrent_summary.avg_words_per_second / single_summary.avg_words_per_second - 1) * 100 if single_summary.avg_words_per_second > 0 else 0
        
        print(f"单路首字节时间: {single_summary.avg_first_chunk_time:.3f} 秒")
        print(f"并发首字节时间: {concurrent_summary.avg_first_chunk_time:.3f} 秒")
        print(f"TTFB变化:       {ttfb_change:+.1f}%")
        
        print(f"单路传输速度:   {single_summary.avg_words_per_second:.0f} 字符/秒")
        print(f"并发传输速度:   {concurrent_summary.avg_words_per_second:.0f} 字符/秒")
        print(f"传输速度变化:   {speed_change:+.1f}%")
        
        print(f"单路数据块数:   {single_summary.total_chunks}")
        print(f"并发数据块总数: {concurrent_summary.total_chunks}")
        
        # 成功率对比
        print(f"\n📊 稳定性对比:")
        print(f"单路成功率:     {single_summary.success_rate:.1f}%")
        print(f"并发成功率:     {concurrent_summary.success_rate:.1f}%")
        
        # 总结
        print(f"\n📝 流式接口测试总结:")
        if concurrent_summary.success_rate >= 90:
            print("✅ 流式接口并发稳定性良好")
        else:
            print("⚠️  流式接口并发稳定性偏低，可能存在问题")
            
        if throughput_improvement > 500:  # 10倍并发应该有较大的吞吐量提升
            print("✅ 流式接口并发性能提升明显")
        else:
            print("⚠️  流式接口并发性能提升有限，可能存在瓶颈")
            
        if abs(ttfb_change) < 50:  # 首字节时间变化不超过50%
            print("✅ 流式响应启动延迟控制良好")
        else:
            print("⚠️  流式响应启动延迟在并发时增加较多")
            
        if speed_change > -30:  # 传输速度下降不超过30%
            print("✅ 流式传输速度在并发时保持稳定")
        else:
            print("⚠️  流式传输速度在并发时明显下降")
    
    print("\n🏁 测试完成!")

if __name__ == "__main__":
    # 设置事件循环策略 (适用于Windows)
    try:
        import uvloop
        asyncio.set_event_loop_policy(uvloop.EventLoopPolicy())
    except ImportError:
        pass
    
    # 运行测试
    asyncio.run(main())