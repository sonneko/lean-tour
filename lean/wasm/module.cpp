// The C entry points of the browser's Lean module. JavaScript calls `judge_init` once, then
// `judge_check` for each answer, and frees every returned string with `judge_free`.
// `lean/Judge.lean` does the work.
#include <cstdlib>
#include <cstring>
#include <lean/lean.h>
#include "initialize/init.h"
#include "kernel/init_module.h"
#include "library/constructions/init_module.h"
#include "library/init_module.h"
#include "library/print.h"
#include "runtime/init_module.h"
#include "runtime/stackinfo.h"
#include "util/init_module.h"
#include "util/io.h"

extern "C" {
lean_object * initialize_Init(uint8_t builtin);
lean_object * initialize_Judge(uint8_t builtin);
lean_object * judge_boot(lean_object * root, lean_object * modules);
lean_object * judge_check_json(lean_object * env, lean_object * request);
lean_object * lean_io_error_to_string(lean_object * error);  // Init.System.IOError
}

namespace lean {
// Replaces the `lean_initialize` of `src/initialize/init.cpp`, which initializes all of `Lean` and
// so would link all of it. `Judge` imports every module it needs, and only those are linked.
extern "C" LEAN_EXPORT void lean_initialize() {
    static bool initialized = false;
    if (initialized) return;
    initialized = true;
    save_stack_info();
    initialize_util_module();
    consume_io_result(initialize_Init(1));
    consume_io_result(initialize_Judge(1));
    initialize_kernel_module();
    init_default_print_fn();
    initialize_library_core_module();
    initialize_library_module();
    initialize_constructions_module();
}
}

static lean_object * g_env = nullptr;

static char * copy(char const * s) {
    char * out = static_cast<char *>(malloc(strlen(s) + 1));
    return out ? strcpy(out, s) : nullptr;
}

// The error message of a failed `IO` action.
static char * failure(lean_object * result) {
    lean_object * text = lean_io_error_to_string(lean_io_result_take_value(result));
    char * out = copy(lean_string_cstr(text));
    lean_dec(text);
    return out;
}

// Stubs for entry points whose Lean modules are not linked (the shell's LLVM emission, the
// debug client) and for a demangler used only in backtraces. Weak, so a real definition
// would win if its module ever joined the link.
extern "C" lean_object * lean_mk_io_error_unsupported_operation(uint32_t code, lean_object * message);
extern "C" {
__attribute__((weak)) lean_object * lean_ir_emit_llvm(lean_object *, lean_object *, lean_object *) {
    return lean_io_result_mk_error(lean_mk_io_error_unsupported_operation(
        0, lean_mk_string("LLVM emission is not available in the browser")));
}
__attribute__((weak)) lean_object * lean_idbg_client_loop(lean_object *, lean_object *, lean_object *) {
    return lean_io_result_mk_error(lean_mk_io_error_unsupported_operation(
        0, lean_mk_string("the debug client is not available in the browser")));
}
__attribute__((weak)) lean_object * lean_demangle_bt_line_cstr(lean_object * line) {
    lean_inc(line);
    return line;
}
}

extern "C" {
// Start Lean and import `Init` from `root`; `modules` lists its modules, one per line.
// Returns null, or the reason why that failed.
char * judge_init(char const * root, char const * modules) {
    lean::lean_initialize();
    lean_io_mark_end_initialization();
    lean_init_task_manager_using(0);
    lean_object * result = judge_boot(lean_mk_string(root), lean_mk_string(modules));
    if (!lean_io_result_is_ok(result)) return failure(result);
    g_env = lean_io_result_take_value(result);
    lean_mark_persistent(g_env);
    return nullptr;
}

// Check one `Judge.Request`, as JSON; returns a `Judge.Report`, as JSON.
char * judge_check(char const * request) {
    lean_object * result = judge_check_json(g_env, lean_mk_string(request));
    if (!lean_io_result_is_ok(result)) return failure(result);
    char * out = copy(lean_string_cstr(lean_io_result_get_value(result)));
    lean_dec_ref(result);
    return out;
}

void judge_free(char * s) { free(s); }
}
