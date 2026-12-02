# -*- coding: utf-8 -*-
"""
定时任务: 每天自动更新数据
使用 schedule 库实现定时执行
"""
import sys
import os
import time
import schedule
from datetime import datetime

# 添加当前目录到路径
sys.path.insert(0, os.path.dirname(__file__))

print("=" * 70)
print("⏰ AKShare 数据定时更新服务")
print("=" * 70)
print(f"启动时间: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
print("=" * 70)

def run_update():
    """执行数据更新"""
    print(f"\n{'='*70}")
    print(f"🔄 开始执行定时更新: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    print(f"{'='*70}")
    
    try:
        # 导入并执行更新脚本
        from update_data_from_akshare import main
        success = main()
        
        if success:
            print(f"\n✅ 定时更新成功: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
        else:
            print(f"\n❌ 定时更新失败: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")
    
    except Exception as e:
        print(f"\n❌ 定时更新异常: {e}")
        import traceback
        traceback.print_exc()

def main():
    """主函数"""
    
    # 配置定时任务
    print("\n📅 定时任务配置:")
    print("-" * 70)
    
    # 每天18:00更新 (收盘后)
    schedule.every().day.at("18:00").do(run_update)
    print("  ✅ 每天 18:00 更新数据 (收盘后)")
    
    # 每天早上8:00更新 (开盘前)
    schedule.every().day.at("08:00").do(run_update)
    print("  ✅ 每天 08:00 更新数据 (开盘前)")
    
    # 每周一早上7:00更新
    schedule.every().monday.at("07:00").do(run_update)
    print("  ✅ 每周一 07:00 更新数据")
    
    print("-" * 70)
    print("\n💡 提示:")
    print("  - 按 Ctrl+C 停止服务")
    print("  - 服务将在后台持续运行")
    print("  - 可以手动运行 update-data-from-akshare.py 立即更新")
    print("\n" + "=" * 70)
    
    # 立即执行一次
    print("\n🚀 立即执行首次更新...")
    run_update()
    
    # 进入循环
    print(f"\n⏰ 定时服务已启动,等待下次执行...")
    print(f"   下次执行时间: {schedule.next_run()}")
    
    try:
        while True:
            schedule.run_pending()
            time.sleep(60)  # 每分钟检查一次
            
            # 每小时显示一次状态
            if datetime.now().minute == 0:
                print(f"\n⏰ 服务运行中... 下次执行: {schedule.next_run()}")
    
    except KeyboardInterrupt:
        print("\n\n⚠️ 服务已停止")
        sys.exit(0)

if __name__ == "__main__":
    # 检查 schedule 是否安装
    try:
        import schedule
    except ImportError:
        print("❌ 缺少 schedule 库,正在安装...")
        os.system("pip install schedule")
        import schedule
    
    main()
