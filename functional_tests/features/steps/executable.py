import os
import shutil
import sys
import tempfile
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from behave import when, then
from support.subprocess_wrapper import SubprocessWrapper


@when('the executable stdout is captured for "{args}"')
def step_impl(context, args):
    args = args.replace('{workdir}', context.workdir or '')
    args = args.replace('{endpoint}', getattr(context, 's3_endpoint', ''))
    args = args.replace('{bucket}', context.s3_bucket or '')
    wrapper = SubprocessWrapper(context.executable)
    wrapper.run(args)
    context.subprocess_wrapper = wrapper


@when('the executable stdout is captured with no plugins installed for "{args}"')
def step_impl(context, args):
    # A fresh home folder has an empty ~/.flowscripter-io-cli plugin store.
    home = tempfile.mkdtemp(prefix='flowscripter-io-cli-home-')
    env = dict(os.environ, HOME=home, USERPROFILE=home)
    args = args.replace('{workdir}', context.workdir or '')
    wrapper = SubprocessWrapper(context.executable)
    try:
        wrapper.run(args, env=env)
    finally:
        shutil.rmtree(home, ignore_errors=True)
    context.subprocess_wrapper = wrapper


@then('the captured process should complete with exit code {code:d}')
def step_impl(context, code):
    status = context.subprocess_wrapper.returncode
    assert status == code, 'unexpected exit status: {} (expected {}); stderr: {!r}'.format(
        status, code, context.subprocess_wrapper.stderr)


@then('the stdout should contain "{text}"')
def step_impl(context, text):
    text = text.replace('\\n', '\n')
    assert text in context.subprocess_wrapper.stdout, \
        'expected {!r} in stdout {!r}'.format(text, context.subprocess_wrapper.stdout)


@then("the stdout should contain '{text}'")
def step_impl(context, text):
    # Single-quoted variant so text containing literal double quotes (e.g. a
    # JSON snippet like "size": 5) can be matched without any escaping -
    # Gherkin's "{text}" argument doesn't interpret \" as an escaped quote.
    assert text in context.subprocess_wrapper.stdout, \
        'expected {!r} in stdout {!r}'.format(text, context.subprocess_wrapper.stdout)


@then('the stderr should contain "{text}"')
def step_impl(context, text):
    text = text.replace('\\n', '\n')
    assert text in context.subprocess_wrapper.stderr, \
        'expected {!r} in stderr {!r}'.format(text, context.subprocess_wrapper.stderr)


@then('the stdout should not contain "{text}"')
def step_impl(context, text):
    assert text not in context.subprocess_wrapper.stdout, \
        'expected {!r} not in stdout {!r}'.format(text, context.subprocess_wrapper.stdout)


@then('the stdout should contain either "{first}" or "{second}"')
def step_impl(context, first, second):
    stdout = context.subprocess_wrapper.stdout
    assert first in stdout or second in stdout, \
        'expected {!r} or {!r} in stdout {!r}'.format(first, second, stdout)



@then('the plugin store should contain "{package}"')
def step_impl(context, package):
    # A second copy of a package the CLI also bundles, so the scenarios that
    # check error classes exercise the shared module registration.
    path = os.path.expanduser(os.path.join(
        '~', '.flowscripter-io-cli', 'plugins', 'node_modules', *package.split('/')))
    assert os.path.isdir(path), 'expected {!r} to exist'.format(path)
