import multiprocessing as _m
try:
    _m.set_start_method('fork', force=True)
except Exception:
    pass
