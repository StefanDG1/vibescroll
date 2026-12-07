"""Reuse the reviewed resolver and its immutable metadata across two phases."""
import json
import os
import pathlib
import re
import sys
import acquire
import cloud_extraction as extraction

ROOT = pathlib.Path('/home/user/media')
BINARY = '/home/user/tools/yt-dlp'


def run(args, timeout):
    assert os.environ.get('VIBE_DOWNLOAD_PROXY') == 'http://127.0.0.1:47891'
    code, stdout, stderr = acquire.bounded_run(
        args[:1] + ['--proxy', 'http://127.0.0.1:47891'] + args[1:], timeout)
    if code != 0:
        raise ValueError(extraction.downloader_failure_code(stderr, code))
    return stdout


def video_post_metadata(info, platform, post_id):
    expected_extractor = 'Instagram' if platform == 'instagram' else 'TikTok'
    handle_field = 'channel' if platform == 'instagram' else 'uploader'
    handle = info.get(handle_field)
    author_id = info.get('uploader_id')
    if (info.get('extractor_key') != expected_extractor or
            not isinstance(author_id, str) or not re.fullmatch(r'[0-9]{1,30}', author_id) or
            not isinstance(handle, str) or not re.fullmatch(r'[A-Za-z0-9_.]{1,24}' if platform == 'tiktok' else r'[A-Za-z0-9_.]{1,30}', handle)):
        return None
    text = info.get('description')
    return {
        'platform': platform,
        'postId': post_id,
        'authorId': author_id,
        'authorHandle': handle,
        'text': text if isinstance(text, str) and len(text.encode('utf-16-le', errors='surrogatepass')) <= 120000 else '',
    }


def main():
    phase = sys.argv[1]
    if phase == 'inspect':
        request = ROOT / 'request.json'
        assert request.stat().st_size <= 3000 and not request.is_symlink()
        url = json.loads(request.read_text())['url']
        worker = extraction.ResolvedDownloader(ROOT, BINARY, run)
        metadata = worker.inspect(url)
        info = worker.info
        platform, post_id = extraction.resolved_identity(info)
        post = video_post_metadata(info, platform, post_id)
        metadata['resolvedCanonical'] = extraction.resolved_canonical(url, info)
        if post:
            metadata['videoPost'] = post
            if platform == 'tiktok':
                metadata['resolvedCanonical'] = f'https://www.tiktok.com/@{post["authorHandle"].lower()}/video/{post_id}'
        (ROOT / 'metadata.json').write_text(json.dumps(metadata))
    elif phase in ('download', 'download-media'):
        worker = extraction.ResolvedDownloader.resume(ROOT, BINARY, run)
        if phase == 'download-media':
            worker.download()
            return
        tracks = []
        for candidate in extraction.caption_candidates(worker.info):
            try:
                data = worker.retrieve_caption(candidate)
                name = f'caption-{len(tracks)}.{candidate["format"]}'
                extraction.private_write(ROOT / name, data)
                tracks.append({'file': name, 'candidate': {k: candidate[k] for k in ['id', 'origin', 'language', 'translated', 'format']}})
                break
            except (ValueError, OSError):
                continue
        (ROOT / 'captions.json').write_text(json.dumps(tracks))
        worker.download()
    else:
        raise ValueError('invalid_phase')


if __name__ == '__main__':
    try:
        main()
    except ValueError as error:
        # Forward fixed classifications only. Provider stderr stays in the VM.
        code = str(error)
        if code in {
            'source_rate_limited', 'source_transport_unavailable', 'source_access_denied',
            'source_unavailable', 'source_metadata_unavailable', 'source_access_required',
            'source_media_unsupported', 'downloader_runtime_unavailable',
        }:
            print('vibescroll_preparation_issue=' + code)
        sys.exit(1)
